using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class FixLedgerEntryTransactionRelationship : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_LedgerEntry_Transaction_TransactionIdTransaction",
                table: "LedgerEntry");

            migrationBuilder.DropIndex(
                name: "IX_LedgerEntry_TransactionIdTransaction",
                table: "LedgerEntry");

            migrationBuilder.DropColumn(
                name: "TransactionIdTransaction",
                table: "LedgerEntry");

            migrationBuilder.CreateIndex(
                name: "IX_LedgerEntry_IdTransaction",
                table: "LedgerEntry",
                column: "IdTransaction");

            migrationBuilder.AddForeignKey(
                name: "FK_LedgerEntry_Transaction_IdTransaction",
                table: "LedgerEntry",
                column: "IdTransaction",
                principalTable: "Transaction",
                principalColumn: "IdTransaction",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_LedgerEntry_Transaction_IdTransaction",
                table: "LedgerEntry");

            migrationBuilder.DropIndex(
                name: "IX_LedgerEntry_IdTransaction",
                table: "LedgerEntry");

            migrationBuilder.AddColumn<Guid>(
                name: "TransactionIdTransaction",
                table: "LedgerEntry",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.CreateIndex(
                name: "IX_LedgerEntry_TransactionIdTransaction",
                table: "LedgerEntry",
                column: "TransactionIdTransaction");

            migrationBuilder.AddForeignKey(
                name: "FK_LedgerEntry_Transaction_TransactionIdTransaction",
                table: "LedgerEntry",
                column: "TransactionIdTransaction",
                principalTable: "Transaction",
                principalColumn: "IdTransaction",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
