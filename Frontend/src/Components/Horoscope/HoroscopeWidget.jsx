import React, { useState } from 'react';
import astrologyIcon from '../../assets/icons/Astrology.svg';

const ZODIAC_SIGNS = [
    'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
    'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'
];

const MOCK_HOROSCOPES = {
    Aquarius: "It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout. The of using and a search for will uncover many web sites still There are many variations of passages...",
    Aries: "Today brings a surge of energy. Focus on your personal goals and don't let minor setbacks discourage you.",
    Taurus: "Finances are in focus today. Look for long-term investment opportunities rather than quick wins.",
    Gemini: "Communication is key. You might hear from an old friend or have a significant conversation with a partner.",
    Cancer: "Trust your intuition. Home and family matters may require your attention today.",
    Leo: "Your creativity is at a peak. It's a great day to start a new project or showcase your talents.",
    Virgo: "Pay attention to details at work. A meticulous approach will save you time later.",
    Libra: "Balance is essential. Try to find a middle ground in any conflicts that arise today.",
    Scorpio: "Intense emotions may surface. Use this energy for transformation and self-discovery.",
    Sagittarius: "Adventure calls! Even if you can't travel, try something new in your daily routine.",
    Capricorn: "Hard work pays off. You may receive recognition for your recent efforts.",
    Pisces: "Dream big, but stay grounded. Your artistic side is flourishing right now."
};

const HoroscopeWidget = () => {
    const [selectedSign, setSelectedSign] = useState('Aquarius');

    return (
        <div className="w-full h-full rounded-2xl bg-[#0A0A0A] border border-white/10 p-6 flex flex-col text-white">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold">Today's horoscope</h3>
                <div className="relative">
                    <select
                        value={selectedSign}
                        onChange={(e) => setSelectedSign(e.target.value)}
                        className="appearance-none bg-transparent text-sm font-medium pr-6 focus:outline-none cursor-pointer text-white/90"
                    >
                        {ZODIAC_SIGNS.map(sign => (
                            <option key={sign} value={sign} className="bg-[#1A1A1A] text-white">
                                {sign}
                            </option>
                        ))}
                    </select>
                    <svg className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </div>

            <div className="flex flex-col gap-4 flex-1">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center p-2.5">
                        <img src={astrologyIcon} alt="Zodiac" className="w-full h-full object-contain invert brightness-0" />
                    </div>
                    <span className="text-xl font-bold">{selectedSign}</span>
                </div>

                <p className="text-sm leading-relaxed text-white/60 line-clamp-5">
                    {MOCK_HOROSCOPES[selectedSign] || MOCK_HOROSCOPES['Aquarius']}
                </p>
            </div>
        </div>
    );
};

export default HoroscopeWidget;
