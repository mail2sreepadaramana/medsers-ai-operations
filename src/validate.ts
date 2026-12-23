import type { CatalogueMedicine, Invoice, LineResult, ValidationIssue } from './types';
export function validateInvoice(invoice:Invoice,catalogue:CatalogueMedicine[],knownBatches:Set<string>=new Set()):LineResult[]{
 return invoice.lines.map(line=>{const issues:ValidationIssue[]=[];const medicine=catalogue.find(x=>x.code===line.medicineCode);
 if(!medicine) issues.push({field:'medicineCode',message:'Medicine code is not in the demo catalogue.',severity:'error'}); else if(!medicine.active) issues.push({field:'medicineCode',message:'Medicine is marked inactive in the demo catalogue.',severity:'error'});
 if(!line.batchNumber.trim()) issues.push({field:'batchNumber',message:'Batch number is missing; do not infer it.',severity:'error'});
 if(!validDate(line.expiryDate)) issues.push({field:'expiryDate',message:'Expiry date is missing or invalid.',severity:'error'}); else if(new Date(line.expiryDate+'T00:00:00Z')<=new Date('2026-12-23T00:00:00Z')) issues.push({field:'expiryDate',message:'Expiry date is not in the future relative to the demo reference date.',severity:'warning'});
 if(!Number.isFinite(line.quantity)||line.quantity<=0) issues.push({field:'quantity',message:'Quantity must be greater than zero.',severity:'error'});
 if(!Number.isFinite(line.freeQuantity)||line.freeQuantity<0) issues.push({field:'freeQuantity',message:'Free quantity cannot be negative.',severity:'error'});
 if(!Number.isFinite(line.unitPrice)||line.unitPrice<0) issues.push({field:'unitPrice',message:'Unit price must be non-negative.',severity:'error'});
 if(Number.isFinite(line.mrp)&&Number.isFinite(line.unitPrice)&&line.unitPrice>line.mrp) issues.push({field:'unitPrice',message:'Purchase unit price is higher than stated MRP; verify manually.',severity:'warning'});
 if(knownBatches.has(`${line.medicineCode}:${line.batchNumber}`)) issues.push({field:'batchNumber',message:'Medicine/batch pair already exists in the demo batch set; check for duplicate receipt.',severity:'warning'});
 return {line,issues,status:issues.some(i=>i.severity==='error')?'exception':'ready_for_review'};
 });
}
function validDate(s:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s;}
