use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, MintTo, Transfer};
use anchor_spl::associated_token::AssociatedToken;

declare_id!("CANCERFun1111111111111111111111111111111111");

// ──────────────────────────────────────────────
// Constants
// ──────────────────────────────────────────────
pub const PLATFORM_FEE_BPS: u64 = 50;      // 0.5%
pub const TOTAL_SUPPLY: u64 = 1_000_000_000_000_000; // 1B tokens (6 decimals)
pub const GRADUATION_LAMPORTS: u64 = 85_000_000_000; // 85 SOL in lamports
pub const INITIAL_PRICE: u64 = 30_000;     // lamports per token (base)
pub const CURVE_K_NUM: u64 = 35;           // k numerator (k = 35 / 10^12)
pub const CURVE_K_DEN: u64 = 1_000_000_000_000;

// ──────────────────────────────────────────────
// Program
// ──────────────────────────────────────────────
#[program]
pub mod cancerfun {
    use super::*;

    /// Initialize the global platform config (admin only, called once)
    pub fn initialize(ctx: Context<Initialize>, charity_wallet: Pubkey) -> Result<()> {
        let config = &mut ctx.accounts.config;
        config.admin = ctx.accounts.admin.key();
        config.charity_wallet = charity_wallet;
        config.total_donations = 0;
        config.total_tokens_launched = 0;
        config.bump = ctx.bumps.config;
        Ok(())
    }

    /// Create a new meme coin with bonding curve
    pub fn create_token(
        ctx: Context<CreateToken>,
        name: String,
        symbol: String,
        uri: String,   // metadata URI (IPFS/Arweave)
    ) -> Result<()> {
        require!(name.len() <= 32, CancerError::NameTooLong);
        require!(symbol.len() <= 10, CancerError::SymbolTooLong);

        let token_state = &mut ctx.accounts.token_state;
        token_state.mint = ctx.accounts.mint.key();
        token_state.creator = ctx.accounts.creator.key();
        token_state.name = name;
        token_state.symbol = symbol;
        token_state.uri = uri;
        token_state.tokens_sold = 0;
        token_state.virtual_sol_reserves = 30_000_000_000; // 30 SOL virtual reserves
        token_state.real_sol_reserves = 0;
        token_state.graduated = false;
        token_state.created_at = Clock::get()?.unix_timestamp;
        token_state.bump = ctx.bumps.token_state;

        // Mint full supply to the program's vault PDA
        let cpi_accounts = MintTo {
            mint: ctx.accounts.mint.to_account_info(),
            to: ctx.accounts.vault.to_account_info(),
            authority: ctx.accounts.mint_authority.to_account_info(),
        };
        let seeds = &[b"mint_authority", &[ctx.bumps.mint_authority]];
        let signer = &[&seeds[..]];
        let cpi_ctx = CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            cpi_accounts,
            signer,
        );
        token::mint_to(cpi_ctx, TOTAL_SUPPLY)?;

        // Charge creation fee (0.02 SOL) → 0.5% to charity, rest to platform
        let creation_fee: u64 = 20_000_000; // 0.02 SOL
        let charity_cut = creation_fee * PLATFORM_FEE_BPS / 10_000;
        
        // Transfer charity cut
        anchor_lang::system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                anchor_lang::system_program::Transfer {
                    from: ctx.accounts.creator.to_account_info(),
                    to: ctx.accounts.charity_wallet.to_account_info(),
                },
            ),
            charity_cut,
        )?;

        // Update global stats
        let config = &mut ctx.accounts.config;
        config.total_tokens_launched += 1;
        config.total_donations += charity_cut;

        emit!(TokenCreated {
            mint: ctx.accounts.mint.key(),
            creator: ctx.accounts.creator.key(),
            name: token_state.name.clone(),
            symbol: token_state.symbol.clone(),
            timestamp: token_state.created_at,
        });

        Ok(())
    }

    /// Buy tokens from the bonding curve
    pub fn buy(ctx: Context<Trade>, token_amount: u64, max_sol_cost: u64) -> Result<()> {
        let token_state = &mut ctx.accounts.token_state;
        require!(!token_state.graduated, CancerError::AlreadyGraduated);
        require!(token_amount > 0, CancerError::InvalidAmount);

        // Calculate cost on bonding curve
        let cost = bonding_curve_buy_cost(token_state.tokens_sold, token_amount)?;
        let fee = cost * PLATFORM_FEE_BPS / 10_000;
        let total = cost + fee;

        require!(total <= max_sol_cost, CancerError::SlippageExceeded);

        // Check available tokens in vault
        let available = ctx.accounts.vault.amount;
        require!(token_amount <= available, CancerError::InsufficientTokens);

        // Transfer SOL from buyer to vault
        anchor_lang::system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                anchor_lang::system_program::Transfer {
                    from: ctx.accounts.buyer.to_account_info(),
                    to: ctx.accounts.sol_vault.to_account_info(),
                },
            ),
            cost,
        )?;

        // Transfer fee to charity
        anchor_lang::system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                anchor_lang::system_program::Transfer {
                    from: ctx.accounts.buyer.to_account_info(),
                    to: ctx.accounts.charity_wallet.to_account_info(),
                },
            ),
            fee,
        )?;

        // Transfer tokens from vault to buyer
        let seeds = &[b"vault", token_state.mint.as_ref(), &[ctx.bumps.vault_authority]];
        let signer = &[&seeds[..]];
        let cpi_accounts = Transfer {
            from: ctx.accounts.vault.to_account_info(),
            to: ctx.accounts.buyer_token_account.to_account_info(),
            authority: ctx.accounts.vault_authority.to_account_info(),
        };
        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                cpi_accounts,
                signer,
            ),
            token_amount,
        )?;

        // Update state
        token_state.tokens_sold += token_amount;
        token_state.real_sol_reserves += cost;

        // Update charity total
        ctx.accounts.config.total_donations += fee;

        // Check graduation threshold
        if token_state.real_sol_reserves >= GRADUATION_LAMPORTS {
            token_state.graduated = true;
            emit!(TokenGraduated {
                mint: token_state.mint,
                market_cap: token_state.real_sol_reserves,
                timestamp: Clock::get()?.unix_timestamp,
            });
        }

        emit!(TradeEvent {
            mint: token_state.mint,
            trader: ctx.accounts.buyer.key(),
            is_buy: true,
            token_amount,
            sol_amount: cost,
            fee,
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    /// Sell tokens back to the bonding curve
    pub fn sell(ctx: Context<Trade>, token_amount: u64, min_sol_out: u64) -> Result<()> {
        let token_state = &mut ctx.accounts.token_state;
        require!(!token_state.graduated, CancerError::AlreadyGraduated);
        require!(token_amount > 0, CancerError::InvalidAmount);
        require!(token_amount <= token_state.tokens_sold, CancerError::InvalidAmount);

        // Calculate proceeds
        let proceeds = bonding_curve_sell_proceeds(token_state.tokens_sold, token_amount)?;
        let fee = proceeds * PLATFORM_FEE_BPS / 10_000;
        let net = proceeds - fee;

        require!(net >= min_sol_out, CancerError::SlippageExceeded);
        require!(token_state.real_sol_reserves >= proceeds, CancerError::InsufficientSol);

        // Transfer tokens from seller to vault
        let cpi_accounts = Transfer {
            from: ctx.accounts.buyer_token_account.to_account_info(), // reused for seller
            to: ctx.accounts.vault.to_account_info(),
            authority: ctx.accounts.buyer.to_account_info(),
        };
        token::transfer(
            CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts),
            token_amount,
        )?;

        // Transfer SOL to seller
        **ctx.accounts.sol_vault.try_borrow_mut_lamports()? -= proceeds;
        **ctx.accounts.buyer.try_borrow_mut_lamports()? += net;

        // Transfer fee to charity
        **ctx.accounts.sol_vault.try_borrow_mut_lamports()? -= fee;
        **ctx.accounts.charity_wallet.try_borrow_mut_lamports()? += fee;

        // Update state
        token_state.tokens_sold -= token_amount;
        token_state.real_sol_reserves -= proceeds;
        ctx.accounts.config.total_donations += fee;

        emit!(TradeEvent {
            mint: token_state.mint,
            trader: ctx.accounts.buyer.key(),
            is_buy: false,
            token_amount,
            sol_amount: net,
            fee,
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }
}

// ──────────────────────────────────────────────
// Bonding curve math
// ──────────────────────────────────────────────

/// Cost to buy `amount` tokens when `sold` tokens already sold
/// ∫ from sold to sold+amount of (INITIAL_PRICE + k*x) dx
fn bonding_curve_buy_cost(sold: u64, amount: u64) -> Result<u64> {
    let a = sold as u128;
    let b = (sold + amount) as u128;
    let base = INITIAL_PRICE as u128;
    let k_num = CURVE_K_NUM as u128;
    let k_den = CURVE_K_DEN as u128;

    // base*(b-a) + k/2*(b²-a²)
    let linear = base * (b - a);
    let quadratic = k_num * (b * b - a * a) / (2 * k_den);
    let cost = (linear + quadratic) as u64;

    Ok(cost)
}

/// SOL proceeds when selling `amount` tokens (curve goes down)
fn bonding_curve_sell_proceeds(sold: u64, amount: u64) -> Result<u64> {
    let b = sold as u128;
    let a = (sold - amount) as u128;
    let base = INITIAL_PRICE as u128;
    let k_num = CURVE_K_NUM as u128;
    let k_den = CURVE_K_DEN as u128;

    let linear = base * (b - a);
    let quadratic = k_num * (b * b - a * a) / (2 * k_den);
    let proceeds = (linear + quadratic) as u64;

    Ok(proceeds)
}

// ──────────────────────────────────────────────
// Accounts
// ──────────────────────────────────────────────

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = admin,
        space = 8 + PlatformConfig::INIT_SPACE,
        seeds = [b"config"],
        bump
    )]
    pub config: Account<'info, PlatformConfig>,
    #[account(mut)]
    pub admin: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CreateToken<'info> {
    #[account(
        init,
        payer = creator,
        space = 8 + TokenState::INIT_SPACE,
        seeds = [b"token", mint.key().as_ref()],
        bump
    )]
    pub token_state: Account<'info, TokenState>,

    #[account(
        init,
        payer = creator,
        mint::decimals = 6,
        mint::authority = mint_authority,
    )]
    pub mint: Account<'info, Mint>,

    /// CHECK: PDA mint authority
    #[account(seeds = [b"mint_authority"], bump)]
    pub mint_authority: UncheckedAccount<'info>,

    #[account(
        init,
        payer = creator,
        associated_token::mint = mint,
        associated_token::authority = vault_authority,
    )]
    pub vault: Account<'info, TokenAccount>,

    /// CHECK: PDA vault authority
    #[account(seeds = [b"vault", mint.key().as_ref()], bump)]
    pub vault_authority: UncheckedAccount<'info>,

    #[account(mut, seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, PlatformConfig>,

    /// CHECK: Charity wallet from config
    #[account(mut, address = config.charity_wallet)]
    pub charity_wallet: UncheckedAccount<'info>,

    #[account(mut)]
    pub creator: Signer<'info>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct Trade<'info> {
    #[account(
        mut,
        seeds = [b"token", token_state.mint.as_ref()],
        bump = token_state.bump
    )]
    pub token_state: Account<'info, TokenState>,

    #[account(mut)]
    pub vault: Account<'info, TokenAccount>,

    /// CHECK: PDA vault authority
    #[account(seeds = [b"vault", token_state.mint.as_ref()], bump)]
    pub vault_authority: UncheckedAccount<'info>,

    /// CHECK: SOL vault for this token
    #[account(mut, seeds = [b"sol_vault", token_state.mint.as_ref()], bump)]
    pub sol_vault: UncheckedAccount<'info>,

    #[account(mut)]
    pub buyer_token_account: Account<'info, TokenAccount>,

    #[account(mut, seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, PlatformConfig>,

    /// CHECK: Charity wallet
    #[account(mut, address = config.charity_wallet)]
    pub charity_wallet: UncheckedAccount<'info>,

    #[account(mut)]
    pub buyer: Signer<'info>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

// ──────────────────────────────────────────────
// State
// ──────────────────────────────────────────────

#[account]
#[derive(InitSpace)]
pub struct PlatformConfig {
    pub admin: Pubkey,
    pub charity_wallet: Pubkey,
    pub total_donations: u64,
    pub total_tokens_launched: u64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct TokenState {
    pub mint: Pubkey,
    pub creator: Pubkey,
    #[max_len(32)]
    pub name: String,
    #[max_len(10)]
    pub symbol: String,
    #[max_len(200)]
    pub uri: String,
    pub tokens_sold: u64,
    pub virtual_sol_reserves: u64,
    pub real_sol_reserves: u64,
    pub graduated: bool,
    pub created_at: i64,
    pub bump: u8,
}

// ──────────────────────────────────────────────
// Events
// ──────────────────────────────────────────────

#[event]
pub struct TokenCreated {
    pub mint: Pubkey,
    pub creator: Pubkey,
    pub name: String,
    pub symbol: String,
    pub timestamp: i64,
}

#[event]
pub struct TradeEvent {
    pub mint: Pubkey,
    pub trader: Pubkey,
    pub is_buy: bool,
    pub token_amount: u64,
    pub sol_amount: u64,
    pub fee: u64,
    pub timestamp: i64,
}

#[event]
pub struct TokenGraduated {
    pub mint: Pubkey,
    pub market_cap: u64,
    pub timestamp: i64,
}

// ──────────────────────────────────────────────
// Errors
// ──────────────────────────────────────────────

#[error_code]
pub enum CancerError {
    #[msg("Name too long (max 32 chars)")]
    NameTooLong,
    #[msg("Symbol too long (max 10 chars)")]
    SymbolTooLong,
    #[msg("Invalid token amount")]
    InvalidAmount,
    #[msg("Slippage tolerance exceeded")]
    SlippageExceeded,
    #[msg("Insufficient tokens in vault")]
    InsufficientTokens,
    #[msg("Insufficient SOL in vault")]
    InsufficientSol,
    #[msg("Token has already graduated to Raydium")]
    AlreadyGraduated,
}
