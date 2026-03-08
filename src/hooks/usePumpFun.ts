"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Keypair, Transaction, VersionedTransaction } from "@solana/web3.js";
import { AnchorProvider } from "@coral-xyz/anchor";
import { PumpFunSDK } from "pumpdotfun-sdk";
import { useMemo } from "react";

export function usePumpFun() {
  const { connection } = useConnection();
  const wallet = useWallet();

  // Wrap wallet adapter as Anchor-compatible wallet
  const anchorWallet = useMemo(() => {
    if (!wallet.publicKey || !wallet.signTransaction || !wallet.signAllTransactions)
      return null;
    return {
      publicKey: wallet.publicKey,
      signTransaction: async <T extends Transaction | VersionedTransaction>(tx: T): Promise<T> =>
        wallet.signTransaction!(tx),
      signAllTransactions: async <T extends Transaction | VersionedTransaction>(txs: T[]): Promise<T[]> =>
        wallet.signAllTransactions!(txs),
    };
  }, [wallet]);

  const getSDK = (): PumpFunSDK | null => {
    if (!anchorWallet) return null;
    const provider = new AnchorProvider(connection, anchorWallet, {
      commitment: "confirmed",
    });
    return new PumpFunSDK(provider);
  };

  /**
   * Upload token image + metadata to pump.fun IPFS via our proxy (avoids CORS)
   */
  const uploadMetadata = async (params: {
    name: string;
    symbol: string;
    description: string;
    image: File | null;
    twitter?: string;
    telegram?: string;
    website?: string;
  }) => {
    const formData = new FormData();
    if (params.image) formData.append("file", params.image, params.image.name);
    formData.append("name", params.name);
    formData.append("symbol", params.symbol);
    formData.append("description", params.description);
    formData.append("twitter", params.twitter || "");
    formData.append("telegram", params.telegram || "");
    formData.append("website", params.website || "");
    formData.append("showName", "true");

    const res = await fetch("/api/ipfs", { method: "POST", body: formData });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: "IPFS upload failed" }));
      throw new Error(err.error || "IPFS upload failed");
    }
    return await res.json(); // { metadataUri, metadata: { image, ... } }
  };

  /**
   * Launch a token on pump.fun:
   * 1. Upload metadata to pump.fun IPFS
   * 2. Build create transaction via SDK
   * 3. Sign with mint keypair + Phantom wallet
   * 4. Send to mainnet
   */
  const createToken = async (params: {
    name: string;
    symbol: string;
    description: string;
    image: File | null;
    twitter?: string;
    telegram?: string;
    website?: string;
    initialBuySol?: number;
  }) => {
    if (!wallet.publicKey) throw new Error("Wallet not connected");
    const sdk = getSDK();
    if (!sdk) throw new Error("SDK not ready");

    // Step 1: Upload to IPFS
    const ipfsData = await uploadMetadata(params);
    const metadataUri: string = ipfsData.metadataUri;
    const imageUrl: string = ipfsData.metadata?.image ?? "";

    if (!metadataUri) throw new Error("Failed to get metadata URI from IPFS");

    // Step 2: Generate new mint keypair
    const mintKeypair = Keypair.generate();

    // Step 3: Get create transaction from SDK
    const createTx = await sdk.getCreateInstructions(
      wallet.publicKey,
      params.name,
      params.symbol,
      metadataUri,
      mintKeypair
    );

    // Step 4: Optional initial buy using correct method
    if ((params.initialBuySol ?? 0) > 0) {
      const buyAmountLamports = BigInt(
        Math.floor(params.initialBuySol! * 1_000_000_000)
      );
      const buyTx = await sdk.getBuyInstructionsBySolAmount(
        wallet.publicKey,
        mintKeypair.publicKey,
        buyAmountLamports,
        500n // 5% slippage
      );
      // Merge instructions into one transaction
      buyTx.instructions.forEach((ix) => createTx.add(ix));
    }

    // Step 5: Set blockhash + fee payer
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
    createTx.recentBlockhash = blockhash;
    createTx.feePayer = wallet.publicKey;

    // Step 6: Mint keypair partially signs (new mint account creation)
    createTx.partialSign(mintKeypair);

    // Step 7: User wallet (Phantom) signs
    const signedTx = await wallet.signTransaction!(createTx);

    // Step 8: Send to chain
    const rawTx = signedTx.serialize();
    const signature = await connection.sendRawTransaction(rawTx, {
      skipPreflight: false,
      preflightCommitment: "confirmed",
      maxRetries: 3,
    });

    // Step 9: Confirm
    await connection.confirmTransaction(
      { signature, blockhash, lastValidBlockHeight },
      "confirmed"
    );

    return {
      mint: mintKeypair.publicKey.toBase58(),
      signature,
      metadataUri,
      imageUrl,
      pumpUrl: `https://pump.fun/${mintKeypair.publicKey.toBase58()}`,
    };
  };

  return { createToken, uploadMetadata, isReady: !!anchorWallet };
}
