export function createLuximmoPermissionMiddleware(pool,requireAdmin){
 return function requirePermission(permission,scope="TENANT"){
  return async function(req,res,next){
   try{
    if(req.session?.role==="admin")return requireAdmin(req,res,next);
    if(req.session?.authenticated!==true||req.session?.role!=="employee"||!req.session?.employeeId){
     return res.status(403).json({error:"A LUXIMMO role assignment is required.",code:"LUXIMMO_PERMISSION_REQUIRED"});
    }
    const employee=await pool.query("SELECT active,must_change_password,auth_version FROM employees WHERE id=$1",[req.session.employeeId]);
    if(!employee.rowCount||!employee.rows[0].active||employee.rows[0].must_change_password||Number(req.session.authVersion)!==Number(employee.rows[0].auth_version)){
     req.session=null;
     return res.status(401).json({error:"Employee session is no longer valid. Sign in again."});
    }
    const tenant=typeof req.session.tenantKey==="string"&&req.session.tenantKey.trim()?req.session.tenantKey:"platform";
    const grant=await pool.query("SELECT 1 FROM luximmo_user_role_assignments a JOIN luximmo_role_permissions p ON p.role_key=a.role_key WHERE a.principal_type='EMPLOYEE' AND a.principal_id=$1 AND a.tenant_key=$2 AND (a.expires_at IS NULL OR a.expires_at>NOW()) AND p.permission_key=$3 AND p.scope_key IN ($4,'GLOBAL') LIMIT 1",[String(req.session.employeeId),tenant,permission,scope]);
    if(!grant.rowCount)return res.status(403).json({error:"The assigned LUXIMMO role does not grant this action.",code:"LUXIMMO_PERMISSION_DENIED",permission});
    return next();
   }catch(error){return next(error);}
  };
 };
}
