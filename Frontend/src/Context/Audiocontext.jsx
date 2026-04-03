import React, { createContext, useContext, useRef, useState } from 'react';

const AudioContext = createContext();

export const useAudio = () => {
    const context = useContext(AudioContext);
    if (!context) {
        throw new Error('useAudio must be used within an AudioProvider');
    }
    return context;
};

export const AudioProvider = ({ children }) => {
    const [currentAudio, setCurrentAudio] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [currentNewsId, setCurrentNewsId] = useState(null);
    const audioRef = useRef(null);

    const stopAudio = () => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            audioRef.current = null;
        }
        setIsPlaying(false);
        setCurrentAudio(null);
        setCurrentNewsId(null);
    };

    const pauseAudio = () => {
        if (audioRef.current) {
            audioRef.current.pause();
            setIsPlaying(false);
        }
    };

    const resumeAudio = async () => {
        if (audioRef.current) {
            try {
                await audioRef.current.play();
                setIsPlaying(true);
            } catch (error) {
                console.error('Error resuming audio:', error);
            }
        }
    };

    const playAudio = async (audioUrl, newsId) => {
        // If same audio is already playing, pause it
        if (currentNewsId === newsId && isPlaying) {
            pauseAudio();
            return;
        }

        // If same audio but paused, resume it
        if (currentNewsId === newsId && !isPlaying && audioRef.current) {
            await resumeAudio();
            return;
        }

        // Stop any currently playing audio
        stopAudio();

        setIsLoading(true);
        setCurrentNewsId(newsId);

        try {
            audioRef.current = new Audio(audioUrl);

            audioRef.current.onloadeddata = () => {
                console.log('Audio loaded successfully');
            };

            audioRef.current.oncanplay = () => {
                console.log('Audio can play');
            };

            audioRef.current.onplay = () => {
                console.log('Audio started playing');
                setIsPlaying(true);
            };

            audioRef.current.onpause = () => {
                console.log('Audio paused');
                setIsPlaying(false);
            };

            audioRef.current.onended = () => {
                console.log('Audio ended');
                setIsPlaying(false);
                setCurrentAudio(null);
                setCurrentNewsId(null);
                audioRef.current = null;
            };

            audioRef.current.onerror = (e) => {
                console.error('Audio error:', e);
                setIsPlaying(false);
                setIsLoading(false);
                setCurrentAudio(null);
                setCurrentNewsId(null);
                audioRef.current = null;
            };

            await audioRef.current.play();
            setCurrentAudio(audioUrl);
            setIsPlaying(true);
        } catch (error) {
            console.error('Error playing audio:', error);
            setIsPlaying(false);
            setCurrentAudio(null);
            setCurrentNewsId(null);
            audioRef.current = null;
        } finally {
            setIsLoading(false);
        }
    };

    const value = {
        currentAudio,
        isPlaying,
        isLoading,
        currentNewsId,
        playAudio,
        stopAudio,
        pauseAudio,
        resumeAudio,
    };

    return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
};

export default AudioContext;
