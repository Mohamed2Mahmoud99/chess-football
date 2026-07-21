export function MenuScreen() {
  const board = Array.from({ length: 64 }, (_, i) => {
    const r = Math.floor(i / 8), c = i % 8;
    return (r + c) % 2 === 0;
  });

  const pieces: Record<string, string> = {
    '0,0':'♜','0,1':'♞','0,2':'♝','0,3':'♛','0,4':'♛','0,5':'♝','0,6':'♞','0,7':'♜',
    '1,0':'♟','1,1':'♟','1,2':'♟','1,3':'♟','1,4':'♟','1,5':'♟','1,6':'♟','1,7':'♟',
    '6,0':'♙','6,1':'♙','6,2':'♙','6,3':'♙','6,4':'♙','6,5':'♙','6,6':'♙','6,7':'♙',
    '7,0':'♖','7,1':'♘','7,2':'♗','7,3':'♕','7,4':'♕','7,5':'♗','7,6':'♘','7,7':'♖',
  };

  return (
    <div style={{
      fontFamily: "'DM Sans', system-ui, sans-serif",
      background: '#080808',
      color: '#f2ede4',
      minHeight: '100vh',
      display: 'flex',
      overflow: 'hidden',
      position: 'relative',
    }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet" />

      {/* Ambient bg glows */}
      <div style={{position:'absolute',inset:0,background:'radial-gradient(ellipse 55% 60% at 20% 55%, rgba(200,146,42,.07) 0%, transparent 60%)',pointerEvents:'none'}} />
      <div style={{position:'absolute',inset:0,background:'radial-gradient(ellipse 50% 50% at 80% 25%, rgba(200,146,42,.04) 0%, transparent 65%)',pointerEvents:'none'}} />

      {/* ── LEFT PANEL ── */}
      <div style={{
        flex: '0 0 52%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '72px 64px 72px 80px',
        position: 'relative',
        zIndex: 2,
      }}>
        {/* Eyebrow */}
        <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:32}}>
          <div style={{width:36,height:1,background:'#c8922a',opacity:.5}} />
          <span style={{fontSize:10,fontWeight:600,letterSpacing:'4px',textTransform:'uppercase',color:'#c8922a'}}>Chess Football</span>
        </div>

        {/* Title */}
        <h1 style={{
          fontFamily: "'DM Serif Display', Georgia, serif",
          fontSize: 'clamp(56px, 5vw, 80px)',
          lineHeight: .92,
          letterSpacing: '-2px',
          color: '#f2ede4',
          margin: '0 0 28px',
        }}>
          Think Chess.<br />
          <em style={{fontStyle:'italic', color:'#e8b84a'}}>Play Football.</em>
        </h1>

        {/* Divider */}
        <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:28}}>
          <div style={{flex:1,height:1,background:'#2a2820'}} />
          <div style={{width:4,height:4,borderRadius:'50%',background:'#c8922a',opacity:.5}} />
          <div style={{flex:1,height:1,background:'#2a2820'}} />
        </div>

        {/* Sub */}
        <p style={{
          fontSize: 15,
          fontWeight: 300,
          color: '#7a7168',
          lineHeight: 1.7,
          maxWidth: 360,
          margin: '0 0 48px',
          letterSpacing: '.2px',
        }}>
          Control pieces like a grandmaster. Score goals like a striker. First to find the net wins.
        </p>

        {/* Buttons */}
        <div style={{display:'flex',flexDirection:'column',gap:10,maxWidth:380}}>
          <button style={{
            padding: '18px 28px',
            background: 'linear-gradient(135deg, #c8922a 0%, #d4991e 100%)',
            border: 'none',
            borderRadius: 8,
            color: '#080500',
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '1.5px',
            textTransform: 'uppercase',
            cursor: 'pointer',
            boxShadow: '0 4px 28px rgba(200,146,42,.35)',
            fontFamily: 'inherit',
            transition: 'all .15s',
          }}>⚡ vs AI</button>

          <button style={{
            padding: '17px 28px',
            background: 'transparent',
            border: '1px solid #2a2820',
            borderRadius: 8,
            color: '#f2ede4',
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: '1.2px',
            textTransform: 'uppercase',
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}>⚽ 2 Players — Local</button>

          <button style={{
            padding: '17px 28px',
            background: 'linear-gradient(135deg, #7c3aed 0%, #4c1d95 100%)',
            border: 'none',
            borderRadius: 8,
            color: '#fff',
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '1.2px',
            textTransform: 'uppercase',
            cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(124,58,237,.28)',
            fontFamily: 'inherit',
          }}>🌐 2 Players — Online</button>

          <button style={{
            padding: '14px 28px',
            background: 'transparent',
            border: 'none',
            color: '#4a4540',
            fontSize: 12,
            fontWeight: 500,
            letterSpacing: '.8px',
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}>How to Play</button>
        </div>

        {/* Footer badge */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          marginTop: 48,
          fontSize: 9,
          letterSpacing: '2px',
          textTransform: 'uppercase',
          color: '#2a2820',
        }}>
          <div style={{width:18,height:1,background:'#2a2820'}} />
          Season 2026
        </div>
      </div>

      {/* ── RIGHT PANEL — vivid board visual ── */}
      <div style={{
        flex: '0 0 48%',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
        {/* Gradient fade on left edge */}
        <div style={{position:'absolute',left:0,top:0,bottom:0,width:'40%',background:'linear-gradient(90deg,#080808 0%,transparent 100%)',zIndex:3,pointerEvents:'none'}} />
        {/* Gradient fade on right */}
        <div style={{position:'absolute',right:0,top:0,bottom:0,width:'20%',background:'linear-gradient(90deg,transparent 0%,#080808 100%)',zIndex:3,pointerEvents:'none'}} />
        {/* Subtle amber glow behind board */}
        <div style={{
          position: 'absolute',
          width: 520,
          height: 520,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(200,146,42,.12) 0%, transparent 70%)',
          zIndex: 1,
        }} />

        {/* 3D tilted board */}
        <div style={{
          transform: 'perspective(900px) rotateX(28deg) rotateZ(-8deg)',
          zIndex: 2,
          boxShadow: '0 60px 120px rgba(0,0,0,.9), 0 0 0 1px rgba(255,255,255,.04)',
          borderRadius: 4,
          overflow: 'hidden',
        }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(8, 60px)',
            gridTemplateRows: 'repeat(8, 60px)',
            width: 480,
            height: 480,
          }}>
            {board.map((light, i) => {
              const r = Math.floor(i / 8), c = i % 8;
              const piece = pieces[`${r},${c}`];
              const isGoal = (r === 0 || r === 7) && (c === 3 || c === 4);
              return (
                <div key={i} style={{
                  background: isGoal
                    ? (light ? 'rgba(200,146,42,.35)' : 'rgba(200,146,42,.25)')
                    : light ? '#e8e0c0' : '#5a8830',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 32,
                  boxShadow: isGoal ? 'inset 0 0 0 3px rgba(200,146,42,.8)' : 'none',
                  color: r < 4 ? '#1a1a1a' : '#f8f4ea',
                  textShadow: '0 1px 3px rgba(0,0,0,.5)',
                  filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.4))',
                }}>
                  {piece || (i === 27 ? '⚽' : '')}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
