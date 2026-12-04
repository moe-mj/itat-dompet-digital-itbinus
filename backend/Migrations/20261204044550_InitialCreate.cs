using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "User",
                columns: table => new
                {
                    IdUser = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    PasswordHash = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    Role = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_User", x => x.IdUser);
                    table.CheckConstraint("CK_User_Role", "\"Role\" IN ('ADMIN', 'USER')");
                });

            migrationBuilder.CreateTable(
                name: "IdempotencyKey",
                columns: table => new
                {
                    Key = table.Column<Guid>(type: "uuid", nullable: false),
                    IdUser = table.Column<Guid>(type: "uuid", nullable: false),
                    RequestHash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    Status = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    ResponseCode = table.Column<int>(type: "integer", nullable: true),
                    ResponseBody = table.Column<string>(type: "jsonb", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IdempotencyKey", x => x.Key);
                    table.CheckConstraint("CK_IdempotencyKey_Status", "\"Status\" IN ('PROCESSING', 'DONE', 'FAILED')");
                    table.ForeignKey(
                        name: "FK_IdempotencyKey_User_IdUser",
                        column: x => x.IdUser,
                        principalTable: "User",
                        principalColumn: "IdUser",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Wallet",
                columns: table => new
                {
                    IdWallet = table.Column<Guid>(type: "uuid", nullable: false),
                    IdUser = table.Column<Guid>(type: "uuid", nullable: false),
                    Balance = table.Column<long>(type: "bigint", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Wallet", x => x.IdWallet);
                    table.CheckConstraint("CK_Wallet_Balance", "\"Balance\" >= 0");
                    table.ForeignKey(
                        name: "FK_Wallet_User_IdUser",
                        column: x => x.IdUser,
                        principalTable: "User",
                        principalColumn: "IdUser",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Transaction",
                columns: table => new
                {
                    IdTransaction = table.Column<Guid>(type: "uuid", nullable: false),
                    Type = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    IdFromWallet = table.Column<Guid>(type: "uuid", nullable: true),
                    IdToWallet = table.Column<Guid>(type: "uuid", nullable: false),
                    Amount = table.Column<long>(type: "bigint", nullable: false),
                    Status = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    Note = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: true),
                    IdempotencyKey = table.Column<Guid>(type: "uuid", nullable: false),
                    IdCreatedBy = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Transaction", x => x.IdTransaction);
                    table.CheckConstraint("CK_Transaction_Amount", "\"Amount\" > 0");
                    table.CheckConstraint("CK_Transaction_Status", "\"Status\" IN ('SUCCESS', 'FAILED')");
                    table.CheckConstraint("CK_Transaction_Type", "\"Type\" IN ('TOPUP', 'TRANSFER')");
                    table.CheckConstraint("CK_Transaction_Wallets", "(\"Type\" = 'TOPUP' AND \"IdFromWallet\" IS NULL) OR (\"Type\" = 'TRANSFER' AND \"IdFromWallet\" IS NOT NULL AND \"IdFromWallet\" <> \"IdToWallet\")");
                    table.ForeignKey(
                        name: "FK_Transaction_IdempotencyKey_IdempotencyKey",
                        column: x => x.IdempotencyKey,
                        principalTable: "IdempotencyKey",
                        principalColumn: "Key",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Transaction_User_IdCreatedBy",
                        column: x => x.IdCreatedBy,
                        principalTable: "User",
                        principalColumn: "IdUser",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Transaction_Wallet_IdFromWallet",
                        column: x => x.IdFromWallet,
                        principalTable: "Wallet",
                        principalColumn: "IdWallet",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Transaction_Wallet_IdToWallet",
                        column: x => x.IdToWallet,
                        principalTable: "Wallet",
                        principalColumn: "IdWallet",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "LedgerEntry",
                columns: table => new
                {
                    IdLedgerEntry = table.Column<Guid>(type: "uuid", nullable: false),
                    IdTransaction = table.Column<Guid>(type: "uuid", nullable: false),
                    TransactionIdTransaction = table.Column<Guid>(type: "uuid", nullable: false),
                    IdWallet = table.Column<Guid>(type: "uuid", nullable: false),
                    WalletIdWallet = table.Column<Guid>(type: "uuid", nullable: false),
                    Direction = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    Amount = table.Column<long>(type: "bigint", nullable: false),
                    BalanceAfter = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LedgerEntry", x => x.IdLedgerEntry);
                    table.CheckConstraint("CK_LedgerEntry_Amount", "\"Amount\" > 0");
                    table.CheckConstraint("CK_LedgerEntry_BalanceAfter", "\"BalanceAfter\" >= 0");
                    table.CheckConstraint("CK_LedgerEntry_Direction", "\"Direction\" IN ('DEBIT', 'CREDIT')");
                    table.ForeignKey(
                        name: "FK_LedgerEntry_Transaction_TransactionIdTransaction",
                        column: x => x.TransactionIdTransaction,
                        principalTable: "Transaction",
                        principalColumn: "IdTransaction",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_LedgerEntry_Wallet_WalletIdWallet",
                        column: x => x.WalletIdWallet,
                        principalTable: "Wallet",
                        principalColumn: "IdWallet",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_IdempotencyKey_IdUser",
                table: "IdempotencyKey",
                column: "IdUser");

            migrationBuilder.CreateIndex(
                name: "IX_LedgerEntry_TransactionIdTransaction",
                table: "LedgerEntry",
                column: "TransactionIdTransaction");

            migrationBuilder.CreateIndex(
                name: "IX_LedgerEntry_WalletIdWallet",
                table: "LedgerEntry",
                column: "WalletIdWallet");

            migrationBuilder.CreateIndex(
                name: "IX_Transaction_IdCreatedBy",
                table: "Transaction",
                column: "IdCreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Transaction_IdempotencyKey",
                table: "Transaction",
                column: "IdempotencyKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Transaction_IdFromWallet",
                table: "Transaction",
                column: "IdFromWallet");

            migrationBuilder.CreateIndex(
                name: "IX_Transaction_IdToWallet",
                table: "Transaction",
                column: "IdToWallet");

            migrationBuilder.CreateIndex(
                name: "IX_User_Email",
                table: "User",
                column: "Email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Wallet_IdUser",
                table: "Wallet",
                column: "IdUser",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "LedgerEntry");

            migrationBuilder.DropTable(
                name: "Transaction");

            migrationBuilder.DropTable(
                name: "IdempotencyKey");

            migrationBuilder.DropTable(
                name: "Wallet");

            migrationBuilder.DropTable(
                name: "User");
        }
    }
}
