import React, { useState, useEffect, useRef } from 'react';

// Market data API - Using mock data for now, can be replaced with real API
const marketDataMock = [
    {
        id: 1,
        name: 'NIFTY',
        shortName: 'NIFTY',
        value: 25853.25,
        change: 0.73,
        isPositive: true,
    },
    {
        id: 2,
        name: 'SENSEX',
        shortName: 'SENSEX',
        value: 85612.1,
        change: 0.52,
        isPositive: true,
    },
    {
        id: 3,
        name: 'BANKNIFTY',
        shortName: 'BANKNIFTY',
        value: 48210.55,
        change: -0.18,
        isPositive: false,
    },
];

const MarketWidget = () => {
    const [marketData, setMarketData] = useState(marketDataMock);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const slideRef = useRef(null);

    // Auto slide functionality
    useEffect(() => {
        if (!isHovered && marketData.length > 1) {
            const interval = setInterval(() => {
                setCurrentSlide((prev) => (prev + 1) % marketData.length);
            }, 5000);
            return () => clearInterval(interval);
        }
    }, [isHovered, marketData.length]);

    // Format value with commas
    const formatValue = (value) => {
        return value.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    };

    // Format percentage change
    const formatChange = (change) => {
        const sign = change >= 0 ? '+' : '';
        return `${sign}${change.toFixed(2)}%`;
    };

    // return (
    //     // <div
    //     //     className="w-full bg-white dark:bg-[#111111] rounded-2xl p-4 mt-4 border border-gray-200 dark:border-transparent transition-colors duration-200"
    //     //     onMouseEnter={() => setIsHovered(true)}
    //     //     onMouseLeave={() => setIsHovered(false)}
    //     // >
    //     //     {/* Header */}
    //     //     <div className="flex items-center justify-between mb-4">
    //     //         <div className="flex items-center gap-2">
    //     //             <svg
    //     //                 xmlns="http://www.w3.org/2000/svg"
    //     //                 width="20"
    //     //                 height="20"
    //     //                 viewBox="0 0 24 24"
    //     //                 fill="none"
    //     //                 stroke="currentColor"
    //     //                 strokeWidth="2"
    //     //                 strokeLinecap="round"
    //     //                 strokeLinejoin="round"
    //     //                 className="text-black dark:text-white"
    //     //             >
    //     //                 <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
    //     //                 <polyline points="17 6 23 6 23 12"></polyline>
    //     //             </svg>
    //     //             <h3 className="text-black dark:text-white font-semibold text-lg">Markets</h3>
    //     //         </div>
    //     //         <button className="text-gray-400 hover:text-black dark:hover:text-white transition-colors">
    //     //             <svg
    //     //                 xmlns="http://www.w3.org/2000/svg"
    //     //                 width="20"
    //     //                 height="20"
    //     //                 viewBox="0 0 24 24"
    //     //                 fill="none"
    //     //                 stroke="currentColor"
    //     //                 strokeWidth="2"
    //     //                 strokeLinecap="round"
    //     //                 strokeLinejoin="round"
    //     //             >
    //     //                 <circle cx="12" cy="12" r="1" />
    //     //                 <circle cx="19" cy="12" r="1" />
    //     //                 <circle cx="5" cy="12" r="1" />
    //     //             </svg>
    //     //         </button>
    //     //     </div>

    //     //     {/* Market Items */}
    //     //     <div className="space-y-0" ref={slideRef}>
    //     //         {marketData.map((item, index) => (
    //     //             <div
    //     //                 key={item.id}
    //     //                 className={`border-t border-gray-200 dark:border-gray-800 py-4 ${index === 0 ? 'border-t-0' : ''
    //     //                     }`}
    //     //             >
    //     //                 <div className="flex items-center justify-between">
    //     //                     <div>
    //     //                         <h4 className="text-black dark:text-white font-bold text-lg">{item.name}</h4>
    //     //                         <span className="text-gray-500 text-xs uppercase tracking-wider">
    //     //                             {item.shortName}
    //     //                         </span>
    //     //                     </div>
    //     //                     <div className="text-right">
    //     //                         <span
    //     //                             className={`font-semibold text-lg ${item.isPositive ? 'text-green-500' : 'text-red-500'
    //     //                                 }`}
    //     //                         >
    //     //                             {formatChange(item.change)}
    //     //                         </span>
    //     //                         <p className="text-black dark:text-white text-sm mt-1">
    //     //                             {formatValue(item.value)}
    //     //                         </p>
    //     //                     </div>
    //     //                 </div>
    //     //             </div>
    //     //         ))}
    //     //     </div>

    //     //     {/* Pagination Dots */}
    //     //     <div className="flex items-center justify-between mt-4">
    //     //         <div className="flex gap-1">
    //     //             {marketData.map((_, index) => (
    //     //                 <button
    //     //                     key={index}
    //     //                     onClick={() => setCurrentSlide(index)}
    //     //                     className={`w-2 h-2 rounded-full transition-all duration-300 ${currentSlide === index
    //     //                         ? 'bg-black dark:bg-white w-4'
    //     //                         : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
    //     //                         }`}
    //     //                     aria-label={`Go to slide ${index + 1}`}
    //     //                 />
    //     //             ))}
    //     //         </div>
    //     //         <a
    //     //             href="#"
    //     //             className="text-blue-500 dark:text-blue-400 text-sm font-medium hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
    //     //         >
    //     //             See market
    //     //         </a>
    //     //     </div>
    //     // </div>
    // );
};

export default MarketWidget;
