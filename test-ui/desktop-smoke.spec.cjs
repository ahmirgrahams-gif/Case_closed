const {test,expect}=require("@playwright/test");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const url=pathToFileURL(path.resolve(__dirname,"..","index.html")).href;
const errors=[];
test.beforeEach(async ({page})=>{
  await page.addInitScript(()=>{
    window.caseClosedDevice={
      capabilities:async()=>({native:true,platform:"win32",defenderQuickScan:true}),
      scan:async()=>({scannedAt:new Date().toISOString(),checks:[
        {id:"disk-0",title:"Storage (C:)",status:"attention",summary:"Storage is low",evidence:"5% free",nextStep:"Check Storage settings",source:"Win32_LogicalDisk"},
        {id:"memory",title:"Memory",status:"ok",summary:"Memory is available",evidence:"35% free",nextStep:"No action",source:"OS memory"}
      ]}),
      requestDefenderQuickScan:async()=>({message:"Defender scan requested. Review Windows Security."}),
      aiStatus:async()=>({configured:false}),
      aiConfigure:async key=>({configured:!!key}),
      aiInvestigate:async()=>({summary:"The Wi-Fi dropout is intermittent.",question:"Are other devices affected?",options:["Yes","No"],hypotheses:[{cause:"Driver instability",why:"Only one device disconnects",confidence:"low"}],safe_steps:["Check vendor driver"],verification:["Repeat Wi-Fi test"]}),
      monitorStatus:async()=>({background:false,notifications:true,autoStart:false,startupSupported:true,monitor:{issues:[],history:{available:true,detections:[]},checkedAt:null}}),
      monitorNow:async()=>({background:false,notifications:true,autoStart:false,startupSupported:true,monitor:{issues:[],history:{available:true,detections:[]},checkedAt:new Date().toISOString()}}),
      monitorSettings:async options=>({background:options.background,notifications:options.notifications,autoStart:options.autoStart,startupSupported:true,monitor:{issues:[],history:{available:true,detections:[]}}}),
      inspectFile:async()=>({name:"example.txt",path:"C:\\Users\\Tester\\example.txt",sha256:"abc123",reasons:["No Defender detection"],classification:"Not classified as malicious",canRecycle:true}),
      recycleFile:async()=>({moved:false}),
      onShowPage:()=>{}
    };
  });
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(url);
  await expect(page.locator("#app h1")).toContainText("Investigate");
});
test.afterEach(()=>{expect(errors.splice(0)).toEqual([]);});
test("case intake works and enters guided investigation",async ({page})=>{
  await page.getByRole("button",{name:/Open an investigation/}).click();
  await expect(page.locator("#start")).toBeVisible();
  await expect(page.locator("#smart-open")).toBeVisible();
  await page.locator("#report").fill("My Wi-Fi drops every 10 minutes");
  await page.locator("#start").click();
  await page.locator("#skip").click();
  await expect(page.getByText("ACTIVE INVESTIGATION")).toBeVisible();
  await expect(page.getByText("Do other devices also lose internet access?")).toBeVisible();
});
test("AI investigation navigates from a written symptom",async ({page})=>{
  await page.getByRole("button",{name:/Open an investigation/}).click();
  await page.locator("#report").fill("Wi-Fi drops only on my laptop");
  await page.locator("#smart-open").click();
  await expect(page.locator("#smart-report")).toHaveValue("Wi-Fi drops only on my laptop");
  await expect(page.locator("#ai-save")).toBeVisible();
  await page.locator("#ai-key").fill("sk-test-example-key-abcdef123456");
  await page.locator("#ai-save").click();
  await page.locator("#smart-go").click();
  await expect(page.getByText("Driver instability")).toBeVisible();
  await expect(page.locator("[data-smart-answer]")).toHaveCount(2);
});
test("device scan shows measured evidence and opens a specific case",async ({page})=>{
  await page.getByRole("button",{name:/Scan this device/}).click();
  await page.locator("#scan-now").click();
  await expect(page.getByText("Storage is low").first()).toBeVisible();
  await page.locator("[data-investigate]").first().click();
  await expect(page.locator("#smart-report")).toContainText("Storage");
});
test("alerts and file controls do not silently fail",async ({page})=>{
  await page.locator('button[data-route="alerts"]').click();
  await expect(page.locator("#alert-save")).toBeVisible();
  await page.locator("#alert-refresh").click();
  await page.locator("#file-inspect").click();
  await expect(page.getByText("example.txt").first()).toBeVisible();
  await page.locator("#file-recycle").click();
  await expect(page.getByText("No change was made.")).toBeVisible();
});
test("update log and casebook remain navigable",async ({page})=>{
  await page.locator('button[data-route="updates"]').click();
  await expect(page.getByText("Version 0.4.0")).toBeVisible();
  await page.locator('button[data-route="cases"]').click();
  await expect(page.locator("#newcase")).toBeVisible();
  await page.locator("#newcase").click();
  await expect(page.locator("#report")).toBeVisible();
});
