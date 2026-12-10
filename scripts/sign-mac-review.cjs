"use strict";
const {signAsync}=require("@electron/osx-sign");

// Review builds have no Developer ID certificate. Ad-hoc signatures let macOS
// validate bundle integrity, including Apple Silicon executables; they do not
// identify the publisher or provide Apple notarization/Gatekeeper approval.
module.exports=async function signMacReview(options){
  if(process.platform!=="darwin")throw new Error("macOS review signing requires macOS.");
  await signAsync({
    app:options.app,
    platform:"darwin",
    identity:"-",
    identityValidation:false,
    type:"development",
    preAutoEntitlements:false,
    preEmbedProvisioningProfile:false,
    strictVerify:true,
    optionsForFile:()=>({
      hardenedRuntime:true,
      entitlements:[
        "com.apple.security.cs.allow-jit",
        "com.apple.security.cs.disable-library-validation"
      ]
    })
  });
  console.log("Applied ad-hoc review signatures. This app is not Developer ID signed or notarized.");
};
