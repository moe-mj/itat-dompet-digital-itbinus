using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class FixLedgerEntryWalletRelationship : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_LedgerEntry_Wallet_WalletIdWallet",
                table: "LedgerEntry");

            migrationBuilder.DropIndex(
                name: "IX_LedgerEntry_WalletIdWallet",
                table: "LedgerEntry");

            migrationBuilder.DropColumn(
                name: "WalletIdWallet",
                table: "LedgerEntry");

            migrationBuilder.CreateIndex(
                name: "IX_LedgerEntry_IdWallet",
                table: "LedgerEntry",
                column: "IdWallet");

            migrationBuilder.AddForeignKey(
                name: "FK_LedgerEntry_Wallet_IdWallet",
                table: "LedgerEntry",
                column: "IdWallet",
                principalTable: "Wallet",
                principalColumn: "IdWallet",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_LedgerEntry_Wallet_IdWallet",
                table: "LedgerEntry");

            migrationBuilder.DropIndex(
                name: "IX_LedgerEntry_IdWallet",
                table: "LedgerEntry");

            migrationBuilder.AddColumn<Guid>(
                name: "WalletIdWallet",
                table: "LedgerEntry",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.CreateIndex(
                name: "IX_LedgerEntry_WalletIdWallet",
                table: "LedgerEntry",
                column: "WalletIdWallet");

            migrationBuilder.AddForeignKey(
                name: "FK_LedgerEntry_Wallet_WalletIdWallet",
                table: "LedgerEntry",
                column: "WalletIdWallet",
                principalTable: "Wallet",
                principalColumn: "IdWallet",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
