// A locally installed Chromium can be used when browser downloads are unavailable.
const executablePath=process.env.CASE_CLOSED_CHROMIUM;
module.exports={testDir:"./test-ui",timeout:30000,retries:0,use:{browserName:"chromium",screenshot:"only-on-failure",trace:"retain-on-failure",headless:true,
  ...(executablePath?{launchOptions:{executablePath}}:{})},reporter:"list"};
