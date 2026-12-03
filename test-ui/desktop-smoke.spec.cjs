"use strict";
const {test,expect}=require("@playwright/test");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const url=pathToFileURL(path.resolve(__dirname,"..","index.html")).href;
let errors=[];
test.beforeEach(async ({page})=>{
  errors=[];
  await page.addInitScript(()=>{
    window.caseClosedDevice={
      capabilities:async()=>({native:true,platform:"win32",defenderQuickScan:true}),
      scan:async()=>({scannedAt:new Date().toISOString(),checks:[
        {id:"disk-0",title:"Storage (C:)",status:"attention",summary:"Storage is low",evidence:"5% free",nextStep:"Check Storage settings",source:"Win32_LogicalDisk"},
        {id:"memory",title:"Memory",status:"ok",summary:"Memory is available",evidence:"35% free",nextStep:"No action",source:"OS memory"}
      ]}),
      requestDefenderQuickScan:async()=>({message:"Defender scan requested. Review Windows Security."}),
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
test.afterEach(()=>{expect(errors).toEqual([]);});
test("freeform text opens an adaptive investigation without an API key",async({page})=>{
 await page.getByRole("button",{name:/Describe your problem/}).click();
 await expect(page.locator("#smart-report")).toBeVisible();
 await expect(page.locator("#ai-key")).toHaveCount(0);
 await page.locator("#smart-report").fill("My Wi-Fi disconnects every 10 minutes but my phone stays connected.");
 await page.locator("#smart-begin").click();
 await expect(page.getByText("When your Wi-Fi drops, are other devices affected?")).toBeVisible();
 await page.getByRole("button",{name:"No, only this computer"}).click();
 await expect(page.getByText("Does the computer disconnect on another Wi-Fi network too?")).toBeVisible();
 await page.getByRole("button",{name:"Yes, on multiple networks"}).click();
 await expect(page.getByText("Possible computer Wi-Fi adapter or driver issue")).toBeVisible();
 await expect(page.getByText("How to verify")).toHaveCount(0);
 await expect(page.getByText("Verify the original problem")).toBeVisible();
 await page.getByRole("button",{name:/Still having the problem/}).click();
 await expect(page.getByText("Saved to your local casebook.")).toBeVisible();
});
test("suggested starter works without typed input",async({page})=>{
 await page.locator('button[data-route="smart"]').click();
 await page.getByRole("button",{name:"My computer is very slow"}).click();
 await expect(page.getByText("When does it feel slowest?")).toBeVisible();
});
test("scan evidence carries into issue-specific investigation",async({page})=>{
 await page.locator('button[data-route="scan"]').click();
 await page.locator("#scan-now").click();
 await expect(page.getByText("Storage is low").first()).toBeVisible();
 await page.locator("[data-investigate]").first().click();
 await expect(page.locator("#smart-report")).toHaveValue(/Storage/);
 await page.locator("#smart-begin").click();
 await expect(page.getByText("Attached observations:")).toContainText("Storage");
});
test("alerts and local file review controls respond",async({page})=>{
 await page.locator('button[data-route="alerts"]').click();
 await expect(page.locator("#alert-save")).toBeVisible();
 await page.locator("#alert-refresh").click();
 await page.locator("#file-inspect").click();
 await expect(page.getByText("example.txt").first()).toBeVisible();
 await page.locator("#file-recycle").click();
 await expect(page.getByText("No change was made.")).toBeVisible();
});
test("update log, casebook and navigation work",async({page})=>{
 await page.locator('button[data-route="updates"]').click();
 await expect(page.getByText("Version 0.4.0")).toBeVisible();
 await page.locator('button[data-route="cases"]').click();
 await page.locator("#newcase").click();
 await expect(page.locator("#smart-report")).toBeVisible();
});
