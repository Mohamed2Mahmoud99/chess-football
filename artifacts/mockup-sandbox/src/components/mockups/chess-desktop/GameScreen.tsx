export function GameScreen() {
  const board = Array.from({ length: 64 }, (_, i) => {
    const r = Math.floor(i / 8), c = i % 8;
    return (r + c) % 2 === 0;
  });

  const pieces: Record<string, { sym: string; team: string }> = {
    '0,0':{sym:'♜',team:'p2'},'0,1':{sym:'♞',team:'p2'},'0,2':{sym:'♝',team:'p2'},'0,3':{sym:'♛',team:'p2'},
    '0,4':{sym:'♚',team:'p2'},'0,5':{sym:'♝',team:'p2'},'0,6':{sym:'♞',team:'p2'},'0,7':{sym:'♜',team:'p2'},
    '1,0':{sym:'♟',team:'p2'},'1,1':{sym:'♟',team:'p2'},'1,2':{sym:'♟',team:'p2'},'1,3':{sym:'♟',team:'p2'},
    '1,4':{sym:'♟',team:'p2'},'1,5':{sym:'♟',team:'p2'},'1,6':{sym:'♟',team:'p2'},'1,7':{sym:'♟',team:'p2'},
    '6,0':{sym:'♙',team:'p1'},'6,1':{sym:'♙',team:'p1'},'6,2':{sym:'♙',team:'p1'},'6,3':{sym:'♙',team:'p1'},
    '6,4':{sym:'♙',team:'p1'},'6,5':{sym:'♙',team:'p1'},'6,6':{sym:'♙',team:'p1'},'6,7':{sym:'♙',team:'p1'},
    '7,0':{sym:'♖',team:'p1'},'7,1':{sym:'♘',team:'p1'},'7,2':{sym:'♗',team:'p1'},'7,3':{sym:'♕',team:'p1'},
    '7,4':{sym:'♔',team:'p1'},'7,5':{sym:'♗',team:'p1'},'7,6':{sym:'♘',team:'p1'},'7,7':{sym:'♖',team:'p1'},
  };

  const logEntries = [
    { team:'p1', text:'♕ d3 → d5' },
    { team:'p2', text:'♛ e6 → e4 ⚽' },
    { team:'p1', text:'⚽ → f5' },
    { team:'p2', text:'♟ f7 → f6' },
  ];

  return (
    <div style={{
      fontFamily:"'DM Sans',system-ui,sans-serif",
      background:'#080808',
      color:'#f2ede4',
      minHeight:'100vh',
      display:'flex',
      flexDirection:'column',
      WebkitFontSmoothing:'antialiased',
    }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet" />

      {/* ── TOP NAV BAR ── */}
      <div style={{
        width:'100%',
        borderBottom:'1px solid #1c1a16',
        display:'flex',
        alignItems:'center',
        justifyContent:'space-between',
        padding:'0 40px',
        height:52,
        background:'rgba(8,8,8,.97)',
        backdropFilter:'blur(12px)',
        position:'sticky',
        top:0,
        zIndex:50,
        flexShrink:0,
      }}>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <div style={{width:24,height:1,background:'#c8922a',opacity:.5}} />
          <span style={{fontSize:9,fontWeight:700,letterSpacing:'3.5px',textTransform:'uppercase',color:'#c8922a'}}>Chess Football</span>
        </div>
        <div style={{display:'flex',gap:8}}>
          {['Pass ⚽','Undo','Menu'].map((label,i)=>(
            <button key={i} style={{
              padding:'7px 16px',
              background:'transparent',
              border:'1px solid #2a2820',
              borderRadius:6,
              color: i===0 ? '#6aaff5' : i===2 ? '#c86050' : '#4a4540',
              fontSize:10,
              fontWeight:700,
              letterSpacing:'1.2px',
              textTransform:'uppercase',
              cursor:'pointer',
              fontFamily:'inherit',
            }}>{label}</button>
          ))}
        </div>
      </div>

      {/* ── MAIN CONTENT: board + sidebar ── */}
      <div style={{
        flex:1,
        display:'flex',
        alignItems:'flex-start',
        justifyContent:'center',
        gap:0,
        padding:'0 40px',
        maxWidth:1200,
        margin:'0 auto',
        width:'100%',
      }}>

        {/* ── BOARD COLUMN ── */}
        <div style={{
          flex:'1 1 auto',
          display:'flex',
          flexDirection:'column',
          alignItems:'center',
          justifyContent:'center',
          padding:'40px 40px 40px 0',
        }}>
          {/* File labels top */}
          <div style={{display:'flex',width:560,paddingLeft:20,marginBottom:4}}>
            {['a','b','c','d','e','f','g','h'].map(f=>(
              <div key={f} style={{flex:1,textAlign:'center',fontSize:9,fontWeight:600,color:'#3a3530',letterSpacing:'.5px'}}>{f}</div>
            ))}
          </div>
          <div style={{display:'flex'}}>
            {/* Rank labels */}
            <div style={{display:'flex',flexDirection:'column',width:20,justifyContent:'space-around',height:560}}>
              {[8,7,6,5,4,3,2,1].map(n=>(
                <div key={n} style={{fontSize:9,fontWeight:600,color:'#3a3530',textAlign:'right',paddingRight:4}}>{n}</div>
              ))}
            </div>
            {/* Board */}
            <div style={{
              display:'grid',
              gridTemplateColumns:'repeat(8,70px)',
              gridTemplateRows:'repeat(8,70px)',
              width:560,
              height:560,
              border:'1px solid rgba(255,255,255,.06)',
              borderRadius:3,
              overflow:'hidden',
              boxShadow:'0 0 0 1px rgba(255,255,255,.04), 0 32px 80px rgba(0,0,0,.95)',
            }}>
              {board.map((light,i)=>{
                const r=Math.floor(i/8),c=i%8;
                const pc=pieces[`${r},${c}`];
                const isGoal=(r===0||r===7)&&(c===3||c===4);
                const isSelected=r===6&&c===3;
                const isHint=r===5&&c===3||r===5&&c===4||r===4&&c===3;
                return (
                  <div key={i} style={{
                    background: isSelected ? '#f0e840'
                      : isGoal ? (light?'rgba(200,146,42,.35)':'rgba(200,146,42,.25)')
                      : light ? '#e8e0c0' : '#5a8830',
                    display:'flex',
                    alignItems:'center',
                    justifyContent:'center',
                    position:'relative',
                    cursor:'pointer',
                    boxShadow: isGoal ? 'inset 0 0 0 3px rgba(200,146,42,.8)' : 'none',
                  }}>
                    {isHint && (
                      <div style={{
                        position:'absolute',
                        width:'30%',height:'30%',
                        borderRadius:'50%',
                        background:'rgba(0,0,0,.22)',
                        zIndex:4,
                      }} />
                    )}
                    {pc && (
                      <span style={{
                        fontSize:42,
                        lineHeight:1,
                        color: pc.team==='p1' ? '#f8f4ea' : '#1a1a1a',
                        filter:'drop-shadow(0 2px 5px rgba(0,0,0,.6))',
                        userSelect:'none',
                        position:'relative',
                        zIndex:2,
                      }}>{pc.sym}</span>
                    )}
                    {i===36 && (
                      <span style={{fontSize:38,animation:'pulse 1.4s infinite'}}>⚽</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── SIDEBAR ── */}
        <div style={{
          flex:'0 0 280px',
          display:'flex',
          flexDirection:'column',
          gap:0,
          padding:'40px 0',
          borderLeft:'1px solid #1c1a16',
          paddingLeft:32,
        }}>

          {/* Score card — P2 */}
          <div style={{
            background:'rgba(200,80,64,.04)',
            border:'1px solid rgba(200,80,64,.1)',
            borderRadius:8,
            padding:'16px 20px',
            marginBottom:8,
            display:'flex',
            alignItems:'center',
            justifyContent:'space-between',
          }}>
            <div>
              <div style={{fontSize:9,fontWeight:700,letterSpacing:'2.5px',textTransform:'uppercase',color:'#e87060',marginBottom:4,opacity:.8}}>♛ Black</div>
              <div style={{fontFamily:"'DM Serif Display',serif",fontSize:52,lineHeight:1,color:'#e87060',letterSpacing:-1}}>1</div>
            </div>
            <div style={{fontSize:36,opacity:.15}}>♛</div>
          </div>

          {/* Turn badge */}
          <div style={{
            display:'flex',
            alignItems:'center',
            justifyContent:'center',
            padding:'12px 0',
            marginBottom:8,
          }}>
            <div style={{
              fontSize:9,
              fontWeight:700,
              letterSpacing:'1.5px',
              textTransform:'uppercase',
              padding:'7px 20px',
              borderRadius:20,
              border:'1px solid rgba(74,143,212,.25)',
              background:'rgba(74,143,212,.08)',
              color:'#6aaff5',
            }}>Your turn</div>
          </div>

          {/* Score card — P1 */}
          <div style={{
            background:'rgba(74,143,212,.04)',
            border:'1px solid rgba(74,143,212,.12)',
            borderRadius:8,
            padding:'16px 20px',
            marginBottom:24,
            display:'flex',
            alignItems:'center',
            justifyContent:'space-between',
          }}>
            <div>
              <div style={{fontSize:9,fontWeight:700,letterSpacing:'2.5px',textTransform:'uppercase',color:'#6aaff5',marginBottom:4,opacity:.8}}>♕ White</div>
              <div style={{fontFamily:"'DM Serif Display',serif",fontSize:52,lineHeight:1,color:'#6aaff5',letterSpacing:-1}}>2</div>
            </div>
            <div style={{fontSize:36,opacity:.15}}>♕</div>
          </div>

          {/* Divider */}
          <div style={{height:1,background:'#1c1a16',marginBottom:24}} />

          {/* Move log */}
          <div style={{marginBottom:24}}>
            <div style={{fontSize:9,fontWeight:700,letterSpacing:'3px',textTransform:'uppercase',color:'#3a3530',marginBottom:12}}>Move Log</div>
            <div style={{display:'flex',flexDirection:'column',gap:4,maxHeight:120,overflowY:'auto'}}>
              {logEntries.map((e,i)=>(
                <div key={i} style={{
                  fontSize:11,
                  color: e.team==='p1' ? 'rgba(106,175,245,.75)' : 'rgba(232,112,96,.75)',
                  lineHeight:1.6,
                  display:'flex',
                  alignItems:'center',
                  gap:6,
                }}>
                  <span style={{color:'#3a3530',fontVariantNumeric:'tabular-nums',minWidth:18,textAlign:'right'}}>{i+1}.</span>
                  {e.text}
                </div>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div style={{height:1,background:'#1c1a16',marginBottom:24}} />

          {/* Quick stats */}
          <div style={{display:'flex',gap:8,marginBottom:24}}>
            {[{label:'Moves',val:'18'},{label:'Ball Dist',val:'3'},{label:'Attacks',val:'5'}].map(s=>(
              <div key={s.label} style={{
                flex:1,
                background:'rgba(255,255,255,.015)',
                border:'1px solid #1c1a16',
                borderRadius:6,
                padding:'10px 8px',
                textAlign:'center',
              }}>
                <div style={{fontFamily:"'DM Serif Display',serif",fontSize:22,color:'#f2ede4',lineHeight:1}}>{s.val}</div>
                <div style={{fontSize:8,fontWeight:600,letterSpacing:'1.5px',textTransform:'uppercase',color:'#3a3530',marginTop:4}}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Action buttons */}
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            <button style={{
              padding:'13px 20px',
              background:'rgba(74,143,212,.08)',
              border:'1px solid rgba(74,143,212,.2)',
              borderRadius:7,
              color:'#6aaff5',
              fontSize:11,
              fontWeight:700,
              letterSpacing:'1.2px',
              textTransform:'uppercase',
              cursor:'pointer',
              fontFamily:'inherit',
              textAlign:'left',
            }}>⚽ Pass Ball</button>
            <div style={{display:'flex',gap:8}}>
              <button style={{
                flex:1,
                padding:'11px 12px',
                background:'transparent',
                border:'1px solid #2a2820',
                borderRadius:7,
                color:'#4a4540',
                fontSize:10,
                fontWeight:700,
                letterSpacing:'1px',
                textTransform:'uppercase',
                cursor:'pointer',
                fontFamily:'inherit',
              }}>↩ Undo</button>
              <button style={{
                flex:1,
                padding:'11px 12px',
                background:'transparent',
                border:'1px solid rgba(200,80,64,.15)',
                borderRadius:7,
                color:'#c86050',
                fontSize:10,
                fontWeight:700,
                letterSpacing:'1px',
                textTransform:'uppercase',
                cursor:'pointer',
                fontFamily:'inherit',
              }}>☰ Menu</button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
