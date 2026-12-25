const classic = [
    ["win8-classic","Windows 8.1 Classic","#1675b9","#00a9e8"],
    ["win8-reborn","Windows 8.1 Reborn","#124d83","#65b5ff"],
    ["win-classic","Windows Classic","#008080","#000080"],
    ["win-aero","Windows Aero","#205880","#8fd4ff"],
    ["win-fluent","Windows Fluent","#234567","#76b9ed"],
    ["osx-mavericks","OS X Mavericks","#176f81","#54b8a9"],
    ["osx-yosemite","OS X Yosemite","#66508b","#ac83d2"],
    ["macos-9","Mac OS 9","#646b83","#bfc4e3"],
    ["serenity-os","SerenityOS","#315b82","#9db5ca"],
    ["ios-7","iOS 7","#62b5dd","#d99bf3"],
    ["ios-26","iOS 26","#344d70","#b4dfff"],
    ["light","TeOS Light","#e7e7e7","#ff7900"],
    ["md3","Material Design 3","#4a3b60","#cdb6ff"],
    ["teos-legacy","TeOS Legacy","#35234e","#b080ff"]
].map(([id,name,...colors]) => ({
    id,name,colors,group:"classic"
}));

const pride = [
    ["rainbow","Rainbow Pride","general",
        ["#e40303","#ff8c00","#ffed00",
         "#008026","#24408e","#732982"]],

    ["trans","Transgender Pride","gender",
        ["#5bcefa","#f5a9b8","#ffffff",
         "#f5a9b8","#5bcefa"]],

    ["nonbinary","Non-binary Pride","gender",
        ["#fff430","#ffffff","#9c59d1","#292929"]],

    ["genderfluid","Genderfluid Pride","gender",
        ["#ff75a2","#ffffff","#be18d6",
         "#171717","#333ebd"]],

    ["genderqueer","Genderqueer Pride","gender",
        ["#b57edc","#ffffff","#4a8123"]],

    ["agender","Agender Pride","gender",
        ["#171717","#b9b9b9","#ffffff",
         "#b8f483","#ffffff","#b9b9b9","#171717"]],

    ["bigender","Bigender Pride","gender",
        ["#c479a2","#eda5cd","#d6c7eb",
         "#ffffff","#d6c7eb","#9cbfea","#6c91d4"]],

    ["demigender","Demigender Pride","gender",
        ["#707070","#b5b5b5","#fbff74",
         "#ffffff","#fbff74","#b5b5b5","#707070"]],

    ["lesbian","Lesbian Pride","orientation",
        ["#d52d00","#ef7627","#ff9a56",
         "#ffffff","#d162a4","#b55690","#a30262"]],

    ["gay","Gay Pride (MLM)","orientation",
        ["#078d70","#26ceaa","#98e8c1",
         "#ffffff","#7bade2","#5049cc","#3d1a78"]],

    ["bisexual","Bisexual Pride","orientation",
        ["#d60270","#d60270","#9b4f96",
         "#0038a8","#0038a8"]],

    ["pansexual","Pansexual Pride","orientation",
        ["#ff218c","#ffd800","#21b1ff"]],

    ["asexual","Asexual Pride","orientation",
        ["#171717","#a3a3a3","#ffffff","#800080"]],

    ["aromantic","Aromantic Pride","orientation",
        ["#3da542","#a7d379","#ffffff",
         "#a9a9a9","#171717"]]
].map(([id,name,group,colors]) => ({
    id,name,group,colors
}));

const themes = [...classic,...pride];
