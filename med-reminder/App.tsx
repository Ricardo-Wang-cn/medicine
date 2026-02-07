
import React, { useState, useEffect, useRef } from 'react';
import { MedicineLog, AppMode } from './types';
import { 
  MORNING_TIME, 
  EVENING_TIME, 
  MEDICINE_LIST, 
  STORAGE_KEY, 
  ALARM_DURATION_MS, 
  VOICE_REPLAY_INTERVAL_MS 
} from './constants';
import { GeminiTTSService } from './services/geminiService';

const App: React.FC = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mode, setMode] = useState<AppMode>(AppMode.NORMAL);
  const [logs, setLogs] = useState<MedicineLog[]>([]);
  const [activeSlot, setActiveSlot] = useState<'Morning' | 'Evening' | null>(null);
  
  const ttsService = useRef(new GeminiTTSService());
  const alarmTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voiceIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setLogs(JSON.parse(saved));
      } catch (e) {
        setLogs([]);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);
      checkReminder(now);
    }, 1000);
    return () => clearInterval(timer);
  }, [logs, mode]);

  const checkReminder = (now: Date) => {
    if (mode !== AppMode.NORMAL) return;
    const timeString = now.toTimeString().slice(0, 5); 
    const dateString = now.toLocaleDateString();

    let slot: 'Morning' | 'Evening' | null = null;
    if (timeString === MORNING_TIME) slot = 'Morning';
    if (timeString === EVENING_TIME) slot = 'Evening';

    if (slot) {
      const alreadyTaken = logs.some(log => log.dateString === dateString && log.timeSlot === slot);
      if (!alreadyTaken) {
        startAlarm(slot);
      }
    }
  };

  const startAlarm = (slot: 'Morning' | 'Evening') => {
    setMode(AppMode.ALARM);
    setActiveSlot(slot);
    const medText = slot === 'Morning' ? MEDICINE_LIST.morning : MEDICINE_LIST.evening;
    
    const speakAction = () => {
      ttsService.current.speak(`外公，该吃药了。现在是${slot === 'Morning' ? '中午' : '傍晚'}吃药时间。记得吃：${medText}。`);
    };

    speakAction();
    voiceIntervalRef.current = setInterval(speakAction, VOICE_REPLAY_INTERVAL_MS);
    
    alarmTimeoutRef.current = setTimeout(() => {
      stopAlarm();
    }, ALARM_DURATION_MS);
  };

  const stopAlarm = () => {
    if (alarmTimeoutRef.current) clearTimeout(alarmTimeoutRef.current);
    if (voiceIntervalRef.current) clearInterval(voiceIntervalRef.current);
    setMode(AppMode.NORMAL);
    setActiveSlot(null);
  };

  const handleTaken = () => {
    if (!activeSlot) return;
    const newLog: MedicineLog = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      timeSlot: activeSlot,
      dateString: new Date().toLocaleDateString()
    };
    setLogs(prev => [newLog, ...prev]);
    stopAlarm();
    ttsService.current.speak("真棒，药已经吃好了。外公辛苦了！");
  };

  const renderNormal = () => (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-green-50">
      <div className="bg-white rounded-[40px] shadow-2xl p-10 w-full max-w-md border-8 border-green-200 text-center">
        <p className="text-3xl text-gray-500 mb-2 font-bold">{currentTime.toLocaleDateString('zh-CN', { weekday: 'long' })}</p>
        <h1 className="text-8xl font-black text-green-600 my-4 tracking-tighter">
          {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </h1>
        <p className="text-2xl text-gray-400">{currentTime.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}</p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 w-full max-w-md">
        <div className="bg-blue-100 p-8 rounded-[30px] border-4 border-blue-200">
          <p className="text-2xl font-bold text-blue-800">上午吃药时间</p>
          <p className="text-6xl font-black text-blue-600 mt-2">{MORNING_TIME}</p>
        </div>
        <div className="bg-orange-100 p-8 rounded-[30px] border-4 border-orange-200">
          <p className="text-2xl font-bold text-orange-800">下午吃药时间</p>
          <p className="text-6xl font-black text-orange-600 mt-2">{EVENING_TIME}</p>
        </div>
      </div>

      <button 
        onClick={() => setMode(AppMode.SUPERVISOR)} 
        className="mt-12 text-gray-400 text-xl font-bold p-4"
      >
        ── 监管者入口 ──
      </button>
    </div>
  );

  const renderAlarm = () => (
    <div className="flex flex-col items-center justify-between min-h-screen p-6 bg-red-600 text-white overflow-hidden">
      <div className="mt-16 text-center w-full">
        <div className="animate-bounce mb-8">
          <span className="text-9xl">💊</span>
        </div>
        <h1 className="text-7xl font-black mb-10 leading-tight">外公，该吃药了！</h1>
        <div className="bg-white text-red-600 p-10 rounded-[40px] shadow-2xl mx-auto w-full border-8 border-yellow-400">
          <p className="text-4xl font-bold mb-6">📢 请服用：</p>
          <p className="text-5xl font-black leading-snug">
            {activeSlot === 'Morning' ? MEDICINE_LIST.morning : MEDICINE_LIST.evening}
          </p>
        </div>
      </div>

      <button 
        onClick={handleTaken} 
        className="mb-16 w-full max-w-lg py-14 bg-green-500 hover:bg-green-600 active:scale-95 transition-all rounded-[50px] shadow-[0_30px_60px_rgba(0,0,0,0.5)] border-8 border-white"
      >
        <span className="text-7xl font-black">我已吃药</span>
      </button>
    </div>
  );

  const renderSupervisor = () => (
    <div className="min-h-screen bg-gray-100 p-6 flex flex-col">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-gray-800">用药记录追踪</h1>
        <button 
          onClick={() => setMode(AppMode.NORMAL)} 
          className="px-8 py-4 bg-gray-800 text-white text-2xl font-bold rounded-2xl"
        >
          退出
        </button>
      </div>

      <div className="flex-1 overflow-y-auto bg-white rounded-[40px] shadow-xl p-6">
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full opacity-30">
            <span className="text-9xl mb-4">📝</span>
            <p className="text-4xl font-bold">暂无记录</p>
          </div>
        ) : (
          <div className="space-y-6">
            {logs.map(log => (
              <div key={log.id} className="flex justify-between items-center p-8 bg-gray-50 rounded-3xl border-2 border-gray-100">
                <div>
                  <p className="text-3xl font-black text-gray-800">{log.dateString}</p>
                  <p className="text-2xl font-bold text-blue-600 mt-1">
                    {log.timeSlot === 'Morning' ? '🌞 上午 (11:30)' : '🌙 下午 (17:30)'}
                  </p>
                </div>
                <div className="text-right">
                  <span className="bg-green-500 text-white px-6 py-2 rounded-full text-2xl font-black">
                    已吃完
                  </span>
                  <p className="text-xl text-gray-400 mt-2 font-mono">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="mt-6 p-6 bg-yellow-50 border-4 border-yellow-200 rounded-3xl">
        <p className="text-xl text-yellow-800 leading-relaxed font-bold">
          💡 提示：记录保存在本手机中。若想远程查看，请监管者定期检查外公手机。
        </p>
      </div>
    </div>
  );

  return (
    <div className="h-screen w-screen overflow-hidden select-none">
      {mode === AppMode.NORMAL && renderNormal()}
      {mode === AppMode.ALARM && renderAlarm()}
      {mode === AppMode.SUPERVISOR && renderSupervisor()}
    </div>
  );
};

export default App;
