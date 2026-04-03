import React from 'react';

const Footer = () => {
    const latestNews = [
        "KISS Bhubaneswar Student...",
        "National Child Awardee Nam...",
        "Delhi University Viral Video",
        "Vijay Hazare Trophy LIVE Up...",
        "Ashes 2025 Live Cricket Score",
        "Imposter Syndrome",
        "Akash-NG Missile System"
    ];

    const electionNews = [
        "Aravalli Hills Controversy",
        "Bangladesh Unrest Photos",
        "Epstein Files",
        "T20 World Cup Squad",
        "Australia Terror Attack",
        "Goa Club Fire",
        "Winters 2025"
    ];

    const weatherUpdates = [
        {
            title: "UP Faces Severe Cold, Schoo...",
            sub: ["Rajasthan Sees Relief From...", "Rajasthan Evening Wrap"]
        },
        {
            title: "Fog Blankets 25 Cities in UP,...",
            sub: ["Bihar Evening Wrap", "UP Evening Wrap"]
        },
        {
            title: "Dense Fog And Falling Temp...",
            sub: ["Rajasthan Evening Wrap", "MP Evening Wrap"]
        },
        {
            title: "Cold Wave Hits UP, Dense Fo...",
            sub: ["Gujarat Evening Wrap", "Bihar Evening Wrap"]
        },
        {
            title: "UP Temperature Drops To 6...",
            sub: ["UP Evening Wrap", "Gujarat Evening Wrap"]
        },
        {
            title: "Dense Fog Covers Madhya P...",
            sub: ["Bihar Evening Wrap", "Rajasthan Evening Wrap"]
        },
        {
            title: "MP Endures Freezing Temper...",
            sub: ["MP Evening Wrap", ""]
        }
    ];

    const groupLinks = [
        "DainikBhaskar.com",
        "DivyaBhaskar.com",
        "DivyaMarathi.com",
        "MoneyBhaskar.com",
    ];

    const bottomLinks = [
        "Terms and Conditions",
        "Refund policy",
        "Contact us",
        "Privacy Policy",
        "Cookie Policy"
    ];

    return (
        <footer className="w-full bg-[#111111] text-[#999999] py-12 px-4 md:px-8 lg:px-16 border-t border-white/5 font-sans">
            <div className="max-w-[1920px] mx-auto flex flex-col gap-12">

                {/* Section 1: Latest News */}
                <div className="w-full">
                    <h3 className="text-white text-lg font-bold mb-4">Latest News</h3>
                    <div className="flex flex-wrap gap-x-8 gap-y-3">
                        {latestNews.map((item, index) => (
                            <a key={index} href="#" className="text-sm hover:text-white transition-colors">
                                {item}
                            </a>
                        ))}
                    </div>
                </div>

                {/* Section 2: Bihar Election Result */}
                <div className="w-full">
                    <h3 className="text-white text-lg font-bold mb-4">Bihar Election Result LIVE</h3>
                    <div className="flex flex-wrap gap-x-12 gap-y-3">
                        {electionNews.map((item, index) => (
                            <a key={index} href="#" className="text-sm hover:text-white transition-colors">
                                {item}
                            </a>
                        ))}
                    </div>
                </div>

                {/* Section 3: Today Weather Update */}
                <div className="w-full">
                    <h3 className="text-white text-lg font-bold mb-4">Today Weather Update</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-6">
                        {weatherUpdates.map((col, idx) => (
                            <div key={idx} className="flex flex-col gap-2">
                                <a href="#" className="text-sm font-medium hover:text-white transition-colors truncate">
                                    {col.title}
                                </a>
                                {col.sub.map((subItem, sIdx) => (
                                    subItem && (
                                        <a key={sIdx} href="#" className="text-xs text-[#666666] hover:text-white transition-colors truncate">
                                            {subItem}
                                        </a>
                                    )
                                ))}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Section 4: Group Site Links */}
                <div className="w-full">
                    <h3 className="text-white text-lg font-bold mb-4">Our Group Site Links</h3>
                    <div className="flex flex-wrap gap-x-16 gap-y-3">
                        {groupLinks.map((item, index) => (
                            <a key={index} href="#" className="text-sm font-medium hover:text-white transition-colors">
                                {item}
                            </a>
                        ))}
                    </div>
                </div>

                {/* Divider */}
                <div className="w-full h-px bg-white/10 mt-4"></div>

                {/* Bottom Bar */}
                <div className="flex flex-col items-center gap-4 pt-2">
                    <div className="flex flex-wrap justify-center gap-4 text-xs md:text-sm">
                        {bottomLinks.map((link, index) => (
                            <div key={index} className="flex items-center gap-4">
                                <a href="#" className="hover:text-white transition-colors">{link}</a>
                                {index < bottomLinks.length - 1 && <span className="text-[#333333]">|</span>}
                            </div>
                        ))}
                    </div>
                    <p className="text-xs text-[#666666]">
                        Copyright@2024-25 DB Corp Ltd. All Rights Reserved
                    </p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;