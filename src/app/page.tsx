'use client'
import { useEffect, useState, useRef } from 'react'
import { client } from '@/lib/sanity'
import { motion, AnimatePresence } from 'framer-motion'
import { QRCodeSVG } from 'qrcode.react'

export default function LiveDashboard() {
  const [peserta, setPeserta] = useState<any[]>([])
  const [selectedPeserta, setSelectedPeserta] = useState<any | null>(null)
  const [showPopUp, setShowPopUp] = useState<any | null>(null)
  const [audioReady, setAudioReady] = useState(false)
  const bellRef = useRef<HTMLAudioElement | null>(null)

  // Inisialisasi Audio Bell
  useEffect(() => {
    bellRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3')
    bellRef.current.load()
  }, [])

  // 1. Fungsi Utama: Suara + PopUp Robotic
  const ucapSelamatDatang = (dataPeserta: any) => {
    if (!audioReady) return;

    // Trigger PopUp Visual
    setShowPopUp(dataPeserta);
    
    // Auto-close PopUp setelah 5 detik
    setTimeout(() => {
      setShowPopUp(null);
    }, 10000);

    const gelarMap: { [key: string]: string } = {
      "\\bhj\\.?\\b": "Ibu Haji",
      "\\bh\\.?\\b": "Bapak Haji",
      "\\bkh\\.?\\b": "Kiai Haji",
      "\\brd\\.?\\b": "Raden",
      "\\br\\.?\\b": "Raden",
      "\\bust\\.?\\b": "Ustadz",
      "\\bdr\\.?\\b": "Dokter",
      "\\bdrg\\.?\\b": "Dokter Gigi",
      "\\bprof\\.?\\b": "Profesor",
      "\\bapt\\.?\\b": "Apoteker",
      "\\bners\\b|\\bns\\.?\\b": "Ners",
      "\\bpsi\\.?\\b": "Psikolog",
      "\\bs\\.pd\\.?\\bi?": "Sarjana Pendidikan",
      "\\bs\\.t\\.?\\b|\\bst\\b": "Sarjana Teknik",
      "\\bs\\.h\\.?\\b|\\bsh\\b": "Sarjana Hukum",
      "\\bs\\.e\\.?\\b|\\bse\\b": "Sarjana Ekonomi",
      "\\bs\\.kom\\.?\\b|\\bskom\\b": "Sarjana Komputer",
      "\\bs\\.sos\\.?\\b|\\bssos\\b": "Sarjana Sosial",
      "\\bs\\.si\\.?\\b|\\bssi\\b": "Sarjana Sains",
      "\\bs\\.ked\\.?\\b|\\bsked\\b": "Sarjana Kedokteran",
      "\\bs\\.ag\\.?\\b|\\bsag\\b": "Sarjana Agama",
      "\\bs\\.psi\\.?\\b|\\bspsi\\b": "Sarjana Psikologi",
      "\\bs\\.pt\\.?\\b|\\bspt\\b": "Sarjana Peternakan",
      "\\bs\\.ip\\.?\\b|\\bsip\\b": "Sarjana Ilmu Politik",
      "\\bs\\.keb\\.?\\b|\\bskeb\\b": "Sarjana Kebidanan",
      "\\bm\\.pd\\.?\\bi?": "Magister Pendidikan",
      "\\bm\\.t\\.?\\b|\\bmt\\b": "Magister Teknik",
      "\\bm\\.h\\.?\\b|\\bmh\\b": "Magister Hukum",
      "\\bm\\.e\\.?\\b|\\bme\\b": "Magister Ekonomi",
      "\\bm\\.kom\\.?\\b|\\bmkom\\b": "Magister Komputer",
      "\\bm\\.si\\.?\\b|\\bmsi\\b": "Magister Sains",
      "\\bm\\.ag\\.?\\b|\\bmag\\b": "Magister Agama",
      "\\bm\\.m\\.?\\b|\\bmm\\b": "Magister Manajemen",
      "\\bm\\.ba\\.?\\b|\\bmba\\b": "Magister Bisnis Administrasi",
      "\\bdr\\.(?!\\s*g)": "Doktor",
    };

    if (bellRef.current) {
      bellRef.current.currentTime = 0;
      bellRef.current.play().then(() => {
        setTimeout(() => {
          if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
            let namaDiucapkan = dataPeserta.nama.toLowerCase();
            Object.keys(gelarMap).forEach((pola) => {
              const regex = new RegExp(pola, "gi");
              namaDiucapkan = namaDiucapkan.replace(regex, gelarMap[pola]);
            });

            const text = `Assalamualaikum saudariku, ukhti ${namaDiucapkan}. Selamat mengikuti kelas dan bahagia selalu.`;
            const utterance = new SpeechSynthesisUtterance(text);
            const voices = window.speechSynthesis.getVoices();
            const indonesianVoice = 
              voices.find(v => v.lang === 'id-ID' && v.name.includes('Google')) || 
              voices.find(v => v.lang === 'id-ID' && v.name.toLowerCase().includes('female')) ||
              voices.find(v => v.lang === 'id-ID');

            if (indonesianVoice) utterance.voice = indonesianVoice;
            utterance.lang = "id-ID";
            utterance.pitch = 1.1;
            utterance.rate = 0.85;
            window.speechSynthesis.speak(utterance);
          }
        }, 1800); 
      }).catch((err) => console.error("Audio error:", err));
    }
  };

  // 2. Logika Real-time Subscription
  useEffect(() => {
    const fetchLatest = async () => {
      try {
        const result = await client.fetch(
          `*[_type == "pendaftar"] | order(_createdAt desc)`,
          {},
          { cache: 'no-store', next: { revalidate: 0 } }
        )
        setPeserta(result)
      } catch (err) { console.error(err) }
    }

    fetchLatest()

    const subscription = client
      .listen(`*[_type == "pendaftar"]`)
      .subscribe((update) => {
        if (update.transition === 'update') {
          const prevDoc = update.previous as any
          const currDoc = update.result as any
          if (currDoc && currDoc.hadir === true && (!prevDoc || prevDoc.hadir === false)) {
            ucapSelamatDatang(currDoc) // Mengirim objek lengkap
            fetchLatest()
          }
        } else {
          fetchLatest()
        }
      })

    const interval = setInterval(fetchLatest, 10000)
    return () => {
      subscription.unsubscribe()
      clearInterval(interval)
    }
  }, [audioReady])

  return (
    <div className="min-h-screen bg-[#060b18] p-4 md:p-10 text-white font-sans overflow-x-hidden selection:bg-yellow-500 selection:text-black">
      
      {/* OVERLAY AKTIVASI */}
      {!audioReady && (
        <div className="fixed inset-0 z-[250] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-6 text-center" onClick={() => setAudioReady(true)}>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="bg-yellow-500 text-black font-black px-12 py-8 rounded-[3rem] shadow-[0_0_70px_rgba(234,179,8,0.2)] flex flex-col items-center gap-3"
          >
            <span className="text-4xl tracking-tighter uppercase italic">Aktifkan Radar Suara</span>
            <span className="text-[10px] opacity-80 font-black tracking-[0.3em] uppercase">Klik untuk memulai monitoring kehadiran</span>
          </motion.button>
        </div>
      )}

      {/* ROBOTIC WELCOME POPUP (SCIENCE/PSIKOLOGIS) */}
          <AnimatePresence>
            {showPopUp && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[200] flex items-center justify-center p-6 pointer-events-none"
              >
                <div className="absolute inset-0 bg-[#060b18]/80 backdrop-blur-xl" />
                
                <motion.div
                  initial={{ scale: 0.8, opacity: 0, rotateY: 30 }}
                  animate={{ scale: 1, opacity: 1, rotateY: 0 }}
                  exit={{ scale: 1.1, opacity: 0, filter: "blur(20px)" }}
                  transition={{ type: "spring", stiffness: 100 }}
                  className="relative w-full max-w-4xl bg-[#0a1120]/95 border-2 border-cyan-500/30 rounded-[3.5rem] overflow-hidden shadow-[0_0_150px_rgba(6,182,212,0.2)]"
                >
                  {/* SCANNING GRID BACKGROUND */}
                  <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#0891b2_1px,transparent_1px),linear-gradient(to_bottom,#0891b2_1px,transparent_1px)] bg-[size:40px_40px]" />
                  
                  {/* MOVING SCANNER LINE */}
                  <motion.div 
                    initial={{ y: -100 }}
                    animate={{ y: 600 }}
                    transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_30px_cyan] z-20"
                  />

                  <div className="p-12 relative z-30">
                    {/* TOP BAR: IDENTITY HEADER */}
                    <div className="flex justify-between items-start mb-10">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <div className="flex gap-1">
                            {[1, 2, 3].map(i => <motion.span key={i} animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: i*0.2 }} className="h-2 w-2 bg-cyan-500 rounded-full" />)}
                          </div>
                          <p className="text-[18px] font-black text-cyan-400 tracking-[0.2em] uppercase">JV Wasthu Diagnostic System</p>
                        </div>
                        <h2 className="text-7xl font-black italic tracking-tighter text-white uppercase leading-none mb-2">
                          {showPopUp.nama}
                        </h2>
                        <div className="inline-block px-4 py-1 bg-cyan-500 text-black text-[10px] font-black uppercase tracking-widest rounded-full">
                          {showPopUp.pekerjaan || "Professional Participant"}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-slate-500 font-mono mb-1 tracking-widest">ENCRYPTION: AES-256</p>
                        <div className="text-3xl font-black text-yellow-500 italic leading-none">STATUS: {showPopUp.paket}</div>
                        <p className="text-cyan-500 font-mono text-[10px] mt-2 underline">{showPopUp.whatsapp}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-8">
                      {/* LEFT COLUMN: BIO DATA */}
                      <div className="col-span-4 space-y-4">
                        <div className="bg-white/5 border border-white/10 rounded-3xl p-5">
                          <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest mb-1">Domisili</p>
                          <p className="text-sm font-bold text-slate-200 uppercase">{showPopUp.alamat || 'Area Tidak Terdeteksi'}</p>
                        </div>
                        <div className="bg-white/5 border border-white/10 rounded-3xl p-5">
                          <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest mb-1">Origin / TTL</p>
                          <p className="text-sm font-bold text-slate-200 uppercase">{showPopUp.ttl || '-'}</p>
                        </div>
                        {/* ROBOTIC AVATAR WITH SPINNING CIRCLES */}
                        <div className="relative aspect-square bg-slate-900 border border-cyan-500/30 rounded-3xl flex items-center justify-center overflow-hidden">
                          <motion.div animate={{ rotate: 360 }} transition={{ duration: 20, repeat: Infinity, ease: "linear" }} className="absolute inset-4 border-2 border-dashed border-cyan-500/20 rounded-full" />
                          <motion.div animate={{ rotate: -360 }} transition={{ duration: 10, repeat: Infinity, ease: "linear" }} className="absolute inset-8 border border-yellow-500/20 rounded-full" />
                          <span className="text-7xl font-black text-cyan-500 relative z-10">{showPopUp.nama?.charAt(0).toUpperCase()}</span>
                          <div className="absolute bottom-4 inset-x-0 text-center text-[8px] font-black text-cyan-500 tracking-[0.3em] animate-pulse">BIB-CLASS VERIFIED</div>
                        </div>
                      </div>

                      {/* RIGHT COLUMN: HEALING & PSYCHOLOGY */}
                      <div className="col-span-8 flex flex-col gap-6">
                        {/* HEALING DIAGNOSTIC BOX */}
                        <div className="flex-1 bg-cyan-500/5 border border-cyan-500/20 rounded-[2.5rem] p-8 relative overflow-hidden">
                          <div className="absolute top-0 right-0 p-4 opacity-20"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-cyan-500"><path d="M12 21v-2m0-14V3m8.485 15.485l-1.414-1.414m-12.142 0l-1.414 1.414M21 12h-2M5 12H3m15.485-6.485l-1.414 1.414m-12.142 0l-1.414-1.414" strokeWidth="2" strokeLinecap="round"/></svg></div>
                          
                          <h3 className="text-cyan-500 font-black text-[10px] tracking-[0.4em] uppercase mb-6 flex items-center gap-2">
                            <span className="h-1 w-8 bg-cyan-500 rounded-full" /> Healing Recommendation
                          </h3>

                          <p className="text-2xl text-slate-100 italic leading-relaxed font-medium mb-8">
                            "{showPopUp.motivasi_ai || showPopUp.motivasi || "Bersiaplah untuk transformasi jiwa yang luar biasa hari ini."}"
                          </p>

                          {/* GRAPHIC PULSE: MENTAL STATE */}
                          <div className="space-y-4">
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Mental Energy Pulse</p>
                            <div className="flex items-end gap-1 h-12">
                              {[...Array(20)].map((_, i) => (
                                <motion.div
                                  key={i}
                                  animate={{ height: [10, Math.random() * 40 + 10, 10] }}
                                  transition={{ repeat: Infinity, duration: 1, delay: i * 0.05 }}
                                  className="flex-1 bg-cyan-500/40 rounded-t-sm"
                                />
                              ))}
                            </div>
                            <div className="flex justify-between text-[8px] font-mono text-cyan-700 uppercase tracking-[0.3em]">
                              <span>Anxiety Level: Low</span>
                              <span>Ready for Healing</span>
                              <span>Potential: Max</span>
                            </div>
                          </div>
                        </div>

                        {/* FOOTER MESSAGE */}
                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-4 flex items-center justify-between px-8">
                          <p className="text-yellow-500 font-black text-[10px] tracking-widest uppercase italic">Selamat Datang di Ekosistem "Bukan Ibu Biasa"</p>
                          <div className="h-2 w-2 bg-yellow-500 rounded-full animate-ping" />
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

      {/* MODAL DETAIL PESERTA (MANUAL KLIK) */}
      <AnimatePresence>
        {selectedPeserta && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedPeserta(null)}
              className="absolute inset-0 bg-[#060b18]/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 30 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 30 }}
              className="relative w-full max-w-3xl bg-[#0d1526] border border-white/10 rounded-[3.5rem] overflow-hidden shadow-2xl"
            >
              <div className="bg-gradient-to-r from-yellow-500/20 to-transparent p-10 border-b border-white/5 flex justify-between items-start">
                <div>
                  <p className="text-yellow-500 font-black tracking-[0.4em] text-[10px] uppercase mb-2">Data Terverifikasi Pajajaran</p>
                  <h2 className="text-5xl font-black uppercase italic tracking-tighter">{selectedPeserta.nama}</h2>
                </div>
                <button onClick={() => setSelectedPeserta(null)} className="h-12 w-12 bg-white/5 rounded-full flex items-center justify-center hover:bg-red-500/20 transition-all font-bold">✕</button>
              </div>
              <div className="p-10 grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-4">
                  {[
                    { label: "STATUS PAKET", value: selectedPeserta.paket, highlight: true },
                    { label: "NOMOR WHATSAPP", value: selectedPeserta.whatsapp },
                    { label: "DOMISILI / ALAMAT", value: selectedPeserta.alamat },
                    { label: "TTL", value: selectedPeserta.ttl },
                    { label: "PROFESI", value: selectedPeserta.pekerjaan },
                  ].map((item, idx) => (
                    <div key={idx} className="bg-white/5 p-5 rounded-[1.5rem] border border-white/5">
                      <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest">{item.label}</p>
                      <p className={`font-bold mt-1 text-lg ${item.highlight ? 'text-yellow-500' : 'text-slate-200'}`}>{item.value || '-'}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-8">
                  <div className="bg-white p-6 rounded-[2.5rem] flex flex-col items-center justify-center shadow-xl">
                    <QRCodeSVG 
                      value={`ATTENDANCE|${selectedPeserta.whatsapp}|${selectedPeserta.nama?.toUpperCase()}|${selectedPeserta.paket}`} 
                      size={200} level="H" includeMargin={false}
                    />
                    <p className="text-[10px] text-black font-black mt-5 tracking-[0.3em] uppercase">Emergency Scan QR</p>
                  </div>
                  <div className="bg-slate-900/80 p-6 rounded-[2rem] border border-yellow-500/10 italic relative">
                    <span className="absolute -top-3 left-6 bg-yellow-500 text-black text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest italic">Motivasi</span>
                    <p className="text-slate-300 text-sm leading-relaxed mt-2 font-medium">"{selectedPeserta.motivasi_ai || selectedPeserta.motivasi || 'Menjadi ibu yang hebat.'}"</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto relative z-10">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-8">
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
            <div className="flex items-center gap-3 mb-3">
              <div className="h-[2px] w-12 bg-yellow-500" />
              <p className="text-[10px] font-black tracking-[0.4em] text-yellow-500 uppercase">JVWASTHU AUTO SYSTEM v2.3</p>
            </div>
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-none mb-4 uppercase italic">
              BUKAN IBU <span className="text-transparent bg-clip-text bg-gradient-to-br from-white via-slate-400 to-slate-700">BIASA</span>
            </h1>
            <div className="flex items-center gap-4 bg-slate-900/80 backdrop-blur-md border border-slate-800 p-2 px-5 rounded-full w-fit">
              <span className="relative flex h-3 w-3"><span className="animate-ping absolute h-full w-full rounded-full bg-green-400 opacity-75"></span><span className="h-3 w-3 rounded-full bg-green-500"></span></span>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Live Pajajaran Monitoring <span className="mx-2 text-slate-700">|</span> 2026</p>
            </div>
          </motion.div>

          <div className="bg-slate-900/40 backdrop-blur-2xl p-8 rounded-[2.5rem] border border-white/5 shadow-2xl flex items-center gap-12 min-w-[320px]">
            <div className="text-center"><p className="text-[10px] text-slate-500 uppercase font-black tracking-[0.2em] mb-2">Pendaftar</p><p className="text-6xl font-black tabular-nums">{peserta.length}</p></div>
            <div className="h-16 w-[1px] bg-slate-800" />
            <div className="text-center"><p className="text-[10px] text-green-500 uppercase font-black tracking-[0.2em] mb-2">Hadir</p><p className="text-6xl font-black text-green-400 tabular-nums">{peserta.filter(p => p.hadir).length}</p></div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AnimatePresence mode="popLayout">
            {peserta.map((p) => (
              <motion.div
                key={p._id}
                layout
                onClick={() => setSelectedPeserta(p)}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }}
                className={`relative cursor-pointer group rounded-[2.5rem] p-1 transition-all duration-700 ${p.hadir ? 'bg-gradient-to-br from-green-500/30 to-transparent' : 'bg-slate-800/20'}`}
              >
                <div className={`relative h-full w-full bg-[#0d1526] rounded-[2.4rem] border p-6 flex flex-col gap-4 overflow-hidden transition-colors ${p.hadir ? 'border-green-500/40' : 'border-white/5'}`}>
                  <div className="flex items-center justify-between z-10">
                    <div className="flex items-center gap-5">
                      <div className={`h-16 w-16 rounded-[1.2rem] flex items-center justify-center font-black text-2xl ${p.hadir ? 'bg-green-500 text-black rotate-3' : 'bg-slate-800 text-slate-600'}`}>{p.nama?.charAt(0).toUpperCase()}</div>
                      <div>
                        <h3 className={`font-black text-xl uppercase tracking-tighter ${p.hadir ? 'text-white' : 'text-slate-500'}`}>{p.nama}</h3>
                        <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">{p.alamat || 'LOKASI TIDAK ADA'}</p>
                      </div>
                    </div>
                    <span className={`text-[10px] font-black px-4 py-1.5 rounded-full border ${p.paket === 'VIP' ? 'border-yellow-500/50 text-yellow-500 bg-yellow-500/5' : 'border-slate-800 text-slate-600'}`}>{p.paket}</span>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-white/5 z-10 text-[10px] font-black">
                    {p.hadir ? <span className="text-green-400 uppercase tracking-widest">SUDAH HADIR</span> : <span className="text-slate-600 uppercase italic">MENUNGGU...</span>}
                    <span className="text-slate-700 font-mono">KLIK UNTUK DETAIL</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}