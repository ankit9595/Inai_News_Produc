import React, { useEffect } from 'react';

const GoogleAd = ({ className, style, slot, format = 'auto', responsive = 'true', layoutKey }) => {
    useEffect(() => {
        try {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (e) {
            console.error('Google Ads error:', e);
        }
    }, []);

    return (
        <div className={`google-ad-container ${className || ''} min-h-[250px] md:min-h-[100px] bg-[#1C1C1C] flex justify-center items-center relative rounded-xl`} style={style}>
            <span className="absolute text-white/30 text-xs uppercase tracking-wider pointer-events-none">Google Ad</span>
            <ins className="adsbygoogle"
                style={{ display: 'block' }}
                data-ad-client="ca-pub-XXXXXXXXXXXXXXXX" // Replace with your actual Client ID
                data-ad-slot={slot}
                data-ad-format={format}
                data-full-width-responsive={responsive}
                data-ad-layout-key={layoutKey}
            >
            </ins>
        </div>
    );
};

export default GoogleAd;
