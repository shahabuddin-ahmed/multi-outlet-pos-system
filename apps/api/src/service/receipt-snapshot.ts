// What a receipt prints besides the sale itself, saved with the sale
export interface ReceiptSnapshot {
    companyName: string;
    companyTaxNo: string;
    footer: string;
    currency: string;
    timezone: string;
    cashierName: string;
    outlet: { code: string; name: string; address: string | null; phone: string | null };
}
