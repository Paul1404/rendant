import {afterEach,expect,it,vi} from "vitest";
import {readContributions} from "@/server/services/kontor2";
import {SVU_TENANT_ID} from "@/server/tenant-context";
const tenant={id:SVU_TENANT_ID,name:"Test",slug:"svu",role:"board" as const};
const year={year:2026,billed:10000,paid:2000,submitted:8000,open:0,pending:0,forecast:null,estimated:0};
const data={current:2026,years:[year,{...year,year:2027,forecast:15000}]};
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals()});
it("never calls Kontor2 for another club, ordinary member or missing key",async()=>{
 const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
 vi.stubEnv("SVU_REVENUE_KEY","x".repeat(48));
 expect(await readContributions({...tenant,id:"other"})).toBeNull();
 expect(await readContributions({...tenant,role:"user"})).toBeNull();
 vi.stubEnv("SVU_REVENUE_KEY","");
 expect(await readContributions(tenant)).toEqual({available:false});
 expect(fetch).not.toHaveBeenCalled();
});
it("reads fresh totals after returns and rejects extra fields and duplicate years",async()=>{
 vi.stubEnv("SVU_REVENUE_KEY","x".repeat(48));
 const fetch=vi.fn().mockResolvedValueOnce(Response.json(data)).mockResolvedValueOnce(Response.json({...data,years:[{...year,submitted:0,open:8000},data.years[1]]})).mockResolvedValueOnce(Response.json({...data,years:[year,year]})).mockResolvedValueOnce(Response.json({...data,members:[]})).mockRejectedValueOnce(new Error("offline"));
 vi.stubGlobal("fetch",fetch);
 expect(await readContributions(tenant)).toEqual({available:true,...data});
 expect(fetch).toHaveBeenCalledWith("https://svu.kontor2.com/api/rendant",expect.objectContaining({redirect:"error",cache:"no-store"}));
 const changed=await readContributions({...tenant,role:"admin"});
 expect(changed?.available&&changed.years[0]?.submitted).toBe(0);
 for(let i=0;i<3;i++)expect(await readContributions(tenant)).toEqual({available:false});
});
