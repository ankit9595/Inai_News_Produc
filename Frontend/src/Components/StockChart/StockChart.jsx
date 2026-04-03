import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useTheme } from '../../Context/ThemeContext';

// Generate realistic stock data based on time period
const generateStockData = (period) => {
    let dataPoints = [];
    let baseValue = 3900;
    let volatility = 0.002;
    let pointCount;

    switch (period) {
        case '1D':
            pointCount = 78; // 6.5 hours of trading, every 5 min
            volatility = 0.001;
            break;
        case '5D':
            pointCount = 50;
            volatility = 0.003;
            break;
        case '1M':
            pointCount = 22;
            volatility = 0.008;
            break;
        case '3M':
            pointCount = 65;
            volatility = 0.012;
            break;
        case 'YTD':
            pointCount = 30;
            volatility = 0.015;
            break;
        case '1Y':
            pointCount = 52;
            volatility = 0.02;
            break;
        case '3Y':
            pointCount = 36;
            volatility = 0.025;
            break;
        case '5Y':
            pointCount = 60;
            volatility = 0.03;
            break;
        case 'Max':
            pointCount = 100;
            volatility = 0.04;
            break;
        default:
            pointCount = 50;
    }

    // Generate random walk data
    for (let i = 0; i < pointCount; i++) {
        const change = (Math.random() - 0.48) * volatility * baseValue;
        baseValue += change;
        baseValue = Math.max(baseValue, 3500); // Minimum value
        baseValue = Math.min(baseValue, 4200); // Maximum value

        dataPoints.push({
            index: i,
            value: baseValue,
            time: getTimeLabel(period, i, pointCount)
        });
    }

    return dataPoints;
};

const getTimeLabel = (period, index, total) => {
    const progress = index / total;

    switch (period) {
        case '1D': {
            const hours = 9 + Math.floor(progress * 6.5);
            const mins = Math.floor((progress * 6.5 * 60) % 60);
            const ampm = hours >= 12 ? 'pm' : 'am';
            const displayHour = hours > 12 ? hours - 12 : hours;
            return `${displayHour}:${mins.toString().padStart(2, '0')} ${ampm}`;
        }
        case '5D':
        case '1M':
            return `Day ${index + 1}`;
        case '3M':
        case 'YTD':
        case '1Y': {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            return months[Math.floor(progress * 12) % 12];
        }
        default:
            return `${index}`;
    }
};

const StockChart = ({ symbol = 'NIFTY 50', showHeader = true }) => {
    const { theme } = useTheme();
    const isLightMode = theme === 'light';

    const [selectedPeriod, setSelectedPeriod] = useState('1D');
    const [data, setData] = useState([]);
    const [hoveredPoint, setHoveredPoint] = useState(null);
    const [currentValue, setCurrentValue] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [stockInfo, setStockInfo] = useState({ name: symbol, change: 0, changePercent: 0 });
    const chartRef = useRef(null);
    const [dimensions, setDimensions] = useState({ width: 600, height: 250 });

    const periods = ['1D', '5D', '1M', '3M', 'YTD', '1Y', '3Y', '5Y', 'Max'];

    // Map period to Yahoo Finance interval and range
    const getPeriodParams = (period) => {
        switch (period) {
            case '1D': return { interval: '5m', range: '1d' };
            case '5D': return { interval: '15m', range: '5d' };
            case '1M': return { interval: '1h', range: '1mo' };
            case '3M': return { interval: '1d', range: '3mo' };
            case 'YTD': return { interval: '1d', range: 'ytd' };
            case '1Y': return { interval: '1d', range: '1y' };
            case '3Y': return { interval: '1wk', range: '3y' };
            case '5Y': return { interval: '1wk', range: '5y' };
            case 'Max': return { interval: '1mo', range: 'max' };
            default: return { interval: '5m', range: '1d' };
        }
    };

    // Fetch real stock data from API
    const fetchStockData = async (period) => {
        const symbolMap = {
            'NIFTY 50': '^NSEI',
            'NIFTY': '^NSEI',
            'SENSEX': '^BSESN',
            'BANKNIFTY': '^NSEBANK'
        };

        const yahooSymbol = symbolMap[symbol] || symbol;
        const { interval, range } = getPeriodParams(period);

        try {
            // Using a CORS proxy for Yahoo Finance API
            const response = await fetch(
                `https://query1.finance.yahoo.com/v8/finance/chart/${yahooSymbol}?interval=${interval}&range=${range}`,
                {
                    headers: { 'Accept': 'application/json' },
                    mode: 'cors'
                }
            );

            if (!response.ok) throw new Error('API request failed');

            const json = await response.json();
            const result = json.chart?.result?.[0];

            if (!result || !result.timestamp || !result.indicators?.quote?.[0]?.close) {
                throw new Error('Invalid data format');
            }

            const timestamps = result.timestamp;
            const closes = result.indicators.quote[0].close;
            const meta = result.meta;

            // Create data points
            const chartData = timestamps.map((ts, i) => ({
                time: new Date(ts * 1000).toISOString(),
                value: closes[i] || closes[i - 1] || 0,
                timestamp: ts
            })).filter(d => d.value > 0);

            // Update stock info
            const currentPrice = meta.regularMarketPrice || chartData[chartData.length - 1]?.value || 0;
            const previousClose = meta.previousClose || chartData[0]?.value || currentPrice;
            const change = currentPrice - previousClose;
            const changePercent = previousClose > 0 ? ((change / previousClose) * 100) : 0;

            setStockInfo({
                name: meta.shortName || symbol,
                change: change,
                changePercent: changePercent
            });

            return chartData;
        } catch (error) {
            console.warn('Stock API failed, using mock data:', error.message);
            // Fallback to mock data
            return null;
        }
    };

    // Fetch data when period changes
    useEffect(() => {
        const loadData = async () => {
            setIsLoading(true);

            // Try real API first
            const apiData = await fetchStockData(selectedPeriod);

            if (apiData && apiData.length > 0) {
                setData(apiData);
                setCurrentValue(apiData[apiData.length - 1].value);
            } else {
                // Fallback to mock data
                const mockData = generateStockData(selectedPeriod);
                setData(mockData);
                if (mockData.length > 0) {
                    setCurrentValue(mockData[mockData.length - 1].value);
                    const firstValue = mockData[0].value;
                    const lastValue = mockData[mockData.length - 1].value;
                    const change = lastValue - firstValue;
                    setStockInfo({
                        name: symbol,
                        change: change,
                        changePercent: (change / firstValue) * 100
                    });
                }
            }

            setIsLoading(false);
        };

        loadData();
    }, [selectedPeriod, symbol]);

    // Handle resize
    useEffect(() => {
        const handleResize = () => {
            if (chartRef.current) {
                const rect = chartRef.current.getBoundingClientRect();
                setDimensions({
                    width: rect.width || 600,
                    height: 250
                });
            }
        };

        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Calculate chart properties
    const chartProps = useMemo(() => {
        if (data.length === 0) return null;

        const values = data.map(d => d.value);
        const minValue = Math.min(...values);
        const maxValue = Math.max(...values);
        const valueRange = maxValue - minValue || 1;

        const padding = { top: 20, right: 80, bottom: 40, left: 10 };
        const chartWidth = dimensions.width - padding.left - padding.right;
        const chartHeight = dimensions.height - padding.top - padding.bottom;

        // Calculate if trend is positive
        const startValue = data[0].value;
        const endValue = data[data.length - 1].value;
        const isPositive = endValue >= startValue;

        return {
            minValue,
            maxValue,
            valueRange,
            padding,
            chartWidth,
            chartHeight,
            isPositive,
            startValue,
            endValue,
            changePercent: ((endValue - startValue) / startValue * 100).toFixed(2)
        };
    }, [data, dimensions]);

    // Generate SVG path
    const generatePath = useMemo(() => {
        if (!chartProps || data.length === 0) return { linePath: '', areaPath: '' };

        const { padding, chartWidth, chartHeight, minValue, valueRange } = chartProps;

        const points = data.map((d, i) => {
            const x = padding.left + (i / (data.length - 1)) * chartWidth;
            const y = padding.top + chartHeight - ((d.value - minValue) / valueRange) * chartHeight;
            return { x, y };
        });

        // Create smooth curve using bezier
        let linePath = `M ${points[0].x} ${points[0].y}`;

        for (let i = 1; i < points.length; i++) {
            const prev = points[i - 1];
            const curr = points[i];
            const cpx = (prev.x + curr.x) / 2;
            linePath += ` Q ${prev.x + (curr.x - prev.x) * 0.5} ${prev.y}, ${cpx} ${(prev.y + curr.y) / 2}`;
        }

        // Simplified smooth line
        linePath = `M ${points[0].x} ${points[0].y}`;
        for (let i = 1; i < points.length; i++) {
            linePath += ` L ${points[i].x} ${points[i].y}`;
        }

        // Area path
        const areaPath = `${linePath} L ${points[points.length - 1].x} ${padding.top + chartHeight} L ${points[0].x} ${padding.top + chartHeight} Z`;

        return { linePath, areaPath, points };
    }, [data, chartProps]);

    // Direct mouse move handler - instant response without RAF delay
    const handleMouseMove = useCallback((e) => {
        if (!chartRef.current || !chartProps || !generatePath.points || data.length === 0) return;

        const rect = chartRef.current.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;

        const { padding, chartWidth } = chartProps;
        const relativeX = mouseX - padding.left;

        // Calculate index with bounds checking
        const rawIndex = (relativeX / chartWidth) * (data.length - 1);
        const index = Math.max(0, Math.min(Math.round(rawIndex), data.length - 1));

        // Only update if we have valid data
        if (generatePath.points[index]) {
            setHoveredPoint({
                ...data[index],
                x: generatePath.points[index].x,
                y: generatePath.points[index].y
            });
        }
    }, [chartProps, data, generatePath.points]);

    const handleMouseLeave = useCallback(() => {
        setHoveredPoint(null);
    }, []);

    if (!chartProps) return null;

    const gradientId = `stockGradient-${symbol}`;
    const lineColor = chartProps.isPositive ? '#22c55e' : '#ef4444';
    const gradientColorStart = chartProps.isPositive ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)';
    const gradientColorEnd = chartProps.isPositive ? 'rgba(34, 197, 94, 0.02)' : 'rgba(239, 68, 68, 0.02)';

    // Theme-based colors
    const themeColors = {
        // Container
        containerBg: isLightMode
            ? 'bg-white border-gray-200'
            : 'bg-gradient-to-b from-[#0f172a] to-[#1e293b] border-slate-700/50',
        // Header
        headerBorder: isLightMode ? 'border-gray-200' : 'border-slate-700/50',
        titleColor: isLightMode ? 'text-gray-900' : 'text-white',
        subtitleColor: isLightMode ? 'text-gray-500' : 'text-slate-400',
        // Period selector
        periodBorder: isLightMode ? 'border-gray-200' : 'border-slate-700/30',
        periodInactive: isLightMode
            ? 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
            : 'text-slate-400 hover:text-white hover:bg-slate-700/50',
        periodButtonIcon: isLightMode
            ? 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
            : 'text-slate-400 hover:text-white hover:bg-slate-700/50',
        // Chart
        gridLineColor: isLightMode ? 'rgba(156, 163, 175, 0.3)' : 'rgba(148, 163, 184, 0.1)',
        priceLineColor: isLightMode ? 'rgba(156, 163, 175, 0.4)' : 'rgba(148, 163, 184, 0.3)',
        axisTextColor: isLightMode ? 'rgba(107, 114, 128, 0.8)' : 'rgba(148, 163, 184, 0.6)',
        hoverLineColor: isLightMode ? 'rgba(107, 114, 128, 0.5)' : 'rgba(148, 163, 184, 0.5)',
        tooltipBg: isLightMode ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 23, 42, 0.95)',
        tooltipTextColor: isLightMode ? '#111827' : 'white',
        // X-axis labels
        xAxisTextColor: isLightMode ? 'text-gray-500' : 'text-slate-400',
        // Loading skeleton
        skeletonBg1: isLightMode ? 'bg-gray-200' : 'bg-slate-600',
        skeletonBg2: isLightMode ? 'bg-gray-300' : 'bg-slate-700',
    };

    return (
        <div className={`w-full rounded-2xl overflow-hidden border shadow-xl ${themeColors.containerBg}`}>
            {/* Header */}
            {showHeader && (
                <div className={`flex items-center justify-between px-4 py-3 border-b ${themeColors.headerBorder}`}>
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${chartProps.isPositive ? 'bg-gradient-to-br from-emerald-500 to-cyan-500' : 'bg-gradient-to-br from-red-500 to-orange-500'}`}>
                                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d={chartProps.isPositive ? "M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" : "M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6"} />
                                </svg>
                            </div>
                            <div>
                                <h3 className={`font-bold text-sm ${themeColors.titleColor}`}>{stockInfo.name || symbol}</h3>
                                <p className={`text-xs ${themeColors.subtitleColor}`}>{isLoading ? 'Loading...' : 'Live Market'}</p>
                            </div>
                        </div>
                    </div>
                    <div className="text-right">
                        {isLoading ? (
                            <div className="animate-pulse">
                                <div className={`h-5 w-24 rounded mb-1 ${themeColors.skeletonBg1}`}></div>
                                <div className={`h-3 w-16 rounded ml-auto ${themeColors.skeletonBg2}`}></div>
                            </div>
                        ) : (
                            <>
                                <p className={`font-bold text-lg ${chartProps.isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                                    ₹{currentValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </p>
                                <p className={`text-xs ${chartProps.isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                                    {stockInfo.change >= 0 ? '+' : ''}{stockInfo.change.toFixed(2)} ({stockInfo.changePercent >= 0 ? '+' : ''}{stockInfo.changePercent.toFixed(2)}%)
                                </p>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Period Selector */}
            <div className={`flex items-center justify-between px-4 py-2 border-b ${themeColors.periodBorder}`}>
                <div className="flex gap-1">
                    {periods.map((period) => (
                        <button
                            key={period}
                            onClick={() => setSelectedPeriod(period)}
                            disabled={isLoading}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${selectedPeriod === period
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                                : themeColors.periodInactive
                                } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {period}
                        </button>
                    ))}
                </div>
                <button className={`p-2 rounded-lg transition-colors ${themeColors.periodButtonIcon}`}>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                    </svg>
                </button>
            </div>

            {/* Chart */}
            <div
                ref={chartRef}
                className="relative cursor-crosshair"
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
            >
                <svg
                    width="100%"
                    height={dimensions.height}
                    viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
                    preserveAspectRatio="none"
                >
                    {/* Gradient */}
                    <defs>
                        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={gradientColorStart} />
                            <stop offset="100%" stopColor={gradientColorEnd} />
                        </linearGradient>
                    </defs>

                    {/* Grid lines */}
                    <g className="grid-lines">
                        {[0.25, 0.5, 0.75, 1].map((ratio, i) => (
                            <line
                                key={i}
                                x1={chartProps.padding.left}
                                y1={chartProps.padding.top + chartProps.chartHeight * ratio}
                                x2={chartProps.padding.left + chartProps.chartWidth}
                                y2={chartProps.padding.top + chartProps.chartHeight * ratio}
                                stroke={themeColors.gridLineColor}
                                strokeDasharray="4,4"
                            />
                        ))}
                    </g>

                    {/* Area fill */}
                    <path
                        d={generatePath.areaPath}
                        fill={`url(#${gradientId})`}
                    />

                    {/* Line */}
                    <path
                        d={generatePath.linePath}
                        fill="none"
                        stroke={lineColor}
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />

                    {/* Current price line */}
                    <line
                        x1={chartProps.padding.left}
                        y1={chartProps.padding.top + chartProps.chartHeight - ((currentValue - chartProps.minValue) / chartProps.valueRange) * chartProps.chartHeight}
                        x2={dimensions.width}
                        y2={chartProps.padding.top + chartProps.chartHeight - ((currentValue - chartProps.minValue) / chartProps.valueRange) * chartProps.chartHeight}
                        stroke={themeColors.priceLineColor}
                        strokeDasharray="4,4"
                    />

                    {/* Current price label */}
                    <g>
                        <rect
                            x={dimensions.width - 75}
                            y={chartProps.padding.top + chartProps.chartHeight - ((currentValue - chartProps.minValue) / chartProps.valueRange) * chartProps.chartHeight - 10}
                            width={70}
                            height={20}
                            rx={4}
                            fill={chartProps.isPositive ? '#22c55e' : '#ef4444'}
                        />
                        <text
                            x={dimensions.width - 40}
                            y={chartProps.padding.top + chartProps.chartHeight - ((currentValue - chartProps.minValue) / chartProps.valueRange) * chartProps.chartHeight + 4}
                            textAnchor="middle"
                            fill="white"
                            fontSize="11"
                            fontWeight="600"
                        >
                            {currentValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </text>
                    </g>

                    {/* Y-axis labels */}
                    <g className="y-axis">
                        {[0, 0.5, 1].map((ratio, i) => {
                            const value = chartProps.minValue + chartProps.valueRange * (1 - ratio);
                            return (
                                <text
                                    key={i}
                                    x={chartProps.padding.left + 5}
                                    y={chartProps.padding.top + chartProps.chartHeight * ratio + 4}
                                    fill={themeColors.axisTextColor}
                                    fontSize="10"
                                >
                                    {value.toFixed(0)}
                                </text>
                            );
                        })}
                    </g>

                    {/* Hover point - with GPU acceleration */}
                    {hoveredPoint && (
                        <g style={{ pointerEvents: 'none' }}>
                            {/* Vertical line */}
                            <line
                                x1={hoveredPoint.x}
                                y1={chartProps.padding.top}
                                x2={hoveredPoint.x}
                                y2={chartProps.padding.top + chartProps.chartHeight}
                                stroke={themeColors.hoverLineColor}
                                strokeWidth={1}
                                style={{ willChange: 'transform' }}
                            />
                            {/* Point */}
                            <circle
                                cx={hoveredPoint.x}
                                cy={hoveredPoint.y}
                                r={6}
                                fill={lineColor}
                                stroke={isLightMode ? '#1f2937' : 'white'}
                                strokeWidth={2}
                                style={{ willChange: 'transform' }}
                            />
                            {/* Tooltip */}
                            <rect
                                x={hoveredPoint.x - 45}
                                y={hoveredPoint.y - 38}
                                width={90}
                                height={26}
                                rx={6}
                                fill={themeColors.tooltipBg}
                                stroke={lineColor}
                                strokeWidth={1}
                                style={{ willChange: 'transform' }}
                            />
                            <text
                                x={hoveredPoint.x}
                                y={hoveredPoint.y - 20}
                                textAnchor="middle"
                                fill={themeColors.tooltipTextColor}
                                fontSize="12"
                                fontWeight="700"
                                style={{ willChange: 'transform' }}
                            >
                                ₹{hoveredPoint.value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </text>
                        </g>
                    )}
                </svg>

                {/* X-axis time labels */}
                <div className={`flex justify-between px-4 pb-3 text-xs ${themeColors.xAxisTextColor}`}>
                    {selectedPeriod === '1D' && (
                        <>
                            <span>9:30 am</span>
                            <span>11:30 am</span>
                            <span>1:30 pm</span>
                            <span>3:30 pm</span>
                        </>
                    )}
                    {selectedPeriod !== '1D' && (
                        <>
                            <span>Start</span>
                            <span>Middle</span>
                            <span>End</span>
                        </>
                    )}
                </div>
            </div>

            {/* Footer */}
            <div className={`flex items-center justify-between px-4 py-3 border-t ${isLightMode ? 'border-gray-200 bg-gray-50' : 'border-slate-700/30 bg-slate-800/30'}`}>
                <button className={`text-sm font-medium transition-colors flex items-center gap-2 ${isLightMode ? 'text-gray-500 hover:text-gray-700' : 'text-slate-400 hover:text-white'}`}>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    Quick Compare
                </button>
                <div className="flex gap-2">
                    <button className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${isLightMode ? 'bg-gray-200 text-gray-700 hover:bg-gray-300' : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/50'}`}>
                        200D MA
                    </button>
                    <button className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${isLightMode ? 'bg-gray-200 text-gray-700 hover:bg-gray-300' : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/50'}`}>
                        50D MA
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StockChart;
