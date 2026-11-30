export async function runReconciliationScan(pool){
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  const candidates=await client.query("SELECT id,status,provider_id,merchant_order_id,updated_at FROM payment_intents WHERE status IN ('PENDING','PROCESSING','UNKNOWN','PARTIALLY_PAID','REFUND_PENDING') ORDER BY updated_at ASC LIMIT 500 FOR UPDATE SKIP LOCKED");
  const exceptions=candidates.rows.map(r=>({paymentId:r.id,providerId:r.provider_id,currentStatus:r.status,reason:"PROVIDER_TRANSACTION_LOOKUP_NOT_IMPLEMENTED"}));
  const status=exceptions.length?"COMPLETED_WITH_EXCEPTIONS":"COMPLETED";
  const run=await client.query("INSERT INTO payment_reconciliation_runs(status,examined_count,matched_count,exception_count,notes,completed_at) VALUES($1,$2,0,$3,$4::jsonb,NOW()) RETURNING *",[status,candidates.rowCount,exceptions.length,JSON.stringify({mode:"SAFE_SCAN_ONLY",exceptions})]);
  await client.query("COMMIT");return {run:run.rows[0],exceptions};
 }catch(e){await client.query("ROLLBACK");throw e;}finally{client.release();}
}
