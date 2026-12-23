export interface InvoiceLine { lineNumber:number; medicineCode:string; medicineName:string; batchNumber:string; expiryDate:string; quantity:number; freeQuantity:number; unitPrice:number; mrp:number; }
export interface Invoice { invoiceNumber:string; invoiceDate:string; distributorCode:string; currency:'INR'; lines:InvoiceLine[]; }
export interface CatalogueMedicine { code:string; name:string; active:boolean; }
export interface ValidationIssue { field:string; message:string; severity:'error'|'warning'; }
export interface LineResult { line:InvoiceLine; issues:ValidationIssue[]; status:'ready_for_review'|'exception'; }
