/* ═══════════════════════════════════════════════════════════════════════════
   Chess Football AI — four calibrated levels (500 / 1200 / 2200 / 3500 Elo)
   All constrained to max 1 second per move via iterative deepening.
   Shared move generator and search engine; per-level evaluation + config.
   ═══════════════════════════════════════════════════════════════════════════ */

// ──── CONSTANTS ────────────────────────────────────────────────────────────
const ROWS=8,COLS=8;
const P1_GOAL_ROW=0,P2_GOAL_ROW=7;
const GOAL_COLS=[3,4];
const CENTER_CELLS=[[3,3],[3,4],[4,3],[4,4]];
function isCenterCell(r,c){return CENTER_CELLS.some(([cr,cc])=>cr===r&&cc===c);}
const PIECE_VAL={K:0,Q:950,R:500,B:330,N:320,P:100};
const PST_PAWN=[
  [0,0,0,0,0,0,0,0],[10,10,10,20,20,10,10,10],
  [5,5,10,25,25,10,5,0],[0,0,5,15,15,5,0,0],
  [5,5,10,20,20,10,5,5],[10,10,10,25,25,10,10,10],
  [20,20,20,30,30,20,20,20],[0,0,0,0,0,0,0,0]];
const PST_KNIGHT=[
  [0,5,10,10,10,10,5,0],[5,10,15,15,15,15,10,5],
  [10,15,20,20,20,20,15,10],[10,15,20,25,25,20,15,10],
  [10,15,20,25,25,20,15,10],[10,15,20,20,20,20,15,10],
  [5,10,15,15,15,15,10,5],[0,5,10,10,10,10,5,0]];
const PST_BISHOP=[
  [5,5,10,10,10,10,5,5],[5,10,15,15,15,15,10,5],
  [10,15,20,20,20,20,15,10],[10,15,20,25,25,20,15,10],
  [10,15,20,25,25,20,15,10],[10,15,20,20,20,20,15,10],
  [5,10,15,15,15,15,10,5],[5,5,10,10,10,10,5,5]];
const PST_ROOK=[
  [10,10,15,20,20,15,10,10],[10,15,20,25,25,20,15,10],
  [10,15,20,25,25,20,15,10],[10,15,20,25,25,20,15,10],
  [10,15,20,25,25,20,15,10],[10,15,20,25,25,20,15,10],
  [15,20,25,30,30,25,20,15],[10,10,15,20,20,15,10,10]];
const PST_QUEEN=[
  [5,10,15,20,20,15,10,5],[10,15,20,25,25,20,15,10],
  [15,20,25,30,30,25,20,15],[15,20,25,30,30,25,20,15],
  [15,20,25,30,30,25,20,15],[15,20,25,30,30,25,20,15],
  [10,15,20,25,25,20,15,10],[5,10,15,20,20,15,10,5]];
const PST_KING=[
  [0,0,10,15,15,10,0,0],[0,0,10,20,20,10,0,0],
  [0,0,5,15,15,5,0,0],[0,0,0,10,10,0,0,0],
  [0,0,0,10,10,0,0,0],[0,0,5,15,15,5,0,0],
  [0,0,10,20,20,10,0,0],[0,0,10,15,15,10,0,0]];
function getPST(type,team,r,c){
  const rr=team==='p1'?7-r:r,cc=team==='p1'?7-c:c;
  switch(type){
    case'P':return PST_PAWN[rr][cc]; case'N':return PST_KNIGHT[rr][cc];
    case'B':return PST_BISHOP[rr][cc]; case'R':return PST_ROOK[rr][cc];
    case'Q':return PST_QUEEN[rr][cc]; case'K':return PST_KING[rr][cc];
    default:return 0;
  }
}

// ──── GLOBAL STATE ─────────────────────────────────────────────────────────
let G={board:[],ball:{r:4,c:3},carrier:null,turn:'p1',aiTeam:'p2',aiDifficulty:'beginner'};

// ──── GAME LOGIC (shared, rules-correct) ──────────────────────────────────
function inB(r,c){return r>=0&&r<ROWS&&c>=0&&c<COLS;}
function pieceAt(r,c){return G.board[r][c]?.piece||null;}
function teamAt(r,c){return G.board[r]?.[c]?.piece?.team||null;}

function getMoves(r,c){
  const pc=pieceAt(r,c);if(!pc)return[];
  const{type,team}=pc;const mv=[];
  const slide=(dr,dc)=>{let rr=r+dr,cc=c+dc;while(inB(rr,cc)){const t=teamAt(rr,cc);if(t===team)break;mv.push({r:rr,c:cc});if(t)break;rr+=dr;cc+=dc;}};
  const step=(dr,dc)=>{const rr=r+dr,cc=c+dc;if(!inB(rr,cc))return;const t=teamAt(rr,cc);if(!t||t!==team)mv.push({r:rr,c:cc});};
  switch(type){
    case'K':for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(dr||dc)step(dr,dc);break;
    case'Q':for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(dr||dc)slide(dr,dc);break;
    case'R':slide(-1,0);slide(1,0);slide(0,-1);slide(0,1);break;
    case'B':slide(-1,-1);slide(-1,1);slide(1,-1);slide(1,1);break;
    case'N':for(const[dr,dc]of[[-2,-1],[-2,1],[2,-1],[2,1],[-1,-2],[-1,2],[1,-2],[1,2]]){const rr=r+dr,cc=c+dc;if(inB(rr,cc)){const t=teamAt(rr,cc);if(!t||t!==team)mv.push({r:rr,c:cc});}}break;
    case'P':{const dir=team==='p1'?-1:1;const rr=r+dir;if(inB(rr,c)&&!pieceAt(rr,c))mv.push({r:rr,c});const startRow=team==='p1'?6:1;if(r===startRow&&inB(r+2*dir,c)&&!pieceAt(rr,c)&&!pieceAt(r+2*dir,c))mv.push({r:r+2*dir,c});for(const dc of[-1,1]){if(!inB(rr,c+dc))continue;if(teamAt(rr,c+dc)&&teamAt(rr,c+dc)!==team)mv.push({r:rr,c:c+dc});}break;}
  }
  return mv;
}

function getPassTargets(r,c){
  const pc=pieceAt(r,c);if(!pc)return[];
  const{type,team}=pc;const mv=[];
  const slide=(dr,dc)=>{let rr=r+dr,cc=c+dc;while(inB(rr,cc)){mv.push({r:rr,c:cc});if(teamAt(rr,cc))break;rr+=dr;cc+=dc;}};
  const step=(dr,dc)=>{const rr=r+dr,cc=c+dc;if(inB(rr,cc))mv.push({r:rr,c:cc});};
  switch(type){
    case'K':for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(dr||dc)step(dr,dc);break;
    case'Q':for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(dr||dc)slide(dr,dc);break;
    case'R':slide(-1,0);slide(1,0);slide(0,-1);slide(0,1);break;
    case'B':slide(-1,-1);slide(-1,1);slide(1,-1);slide(1,1);break;
    case'N':for(const[dr,dc]of[[-2,-1],[-2,1],[2,-1],[2,1],[-1,-2],[-1,2],[1,-2],[1,2]]){const rr=r+dr,cc=c+dc;if(inB(rr,cc))mv.push({r:rr,c:cc});}break;
    case'P':{const dir=team==='p1'?-1:1;const rr=r+dir;if(inB(rr,c))mv.push({r:rr,c});for(const dc of[-1,1])if(inB(rr,c+dc))mv.push({r:rr,c:c+dc});break;}
  }
  return mv.filter(m=>!(m.r===r&&m.c===c));
}

function getAllMoves(team){
  const moves=[];
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    if(G.board[r][c].piece?.team===team){
      for(const m of getMoves(r,c))moves.push({fr:r,fc:c,tr:m.r,tc:m.c,type:'move'});
    }
  }
  if(G.carrier&&G.board[G.carrier.r]?.[G.carrier.c]?.piece?.team===team){
    for(const m of getPassTargets(G.carrier.r,G.carrier.c))
      moves.push({fr:G.carrier.r,fc:G.carrier.c,tr:m.r,tc:m.c,type:'pass'});
  }
  return moves;
}

function distToGoal(r,c,team){
  const gr=team==='p1'?P1_GOAL_ROW:P2_GOAL_ROW;
  return Math.abs(r-gr)+Math.min(...GOAL_COLS.map(gc=>Math.abs(c-gc)));
}

function cloneState(){
  return{
    board:G.board.map(row=>row.map(cell=>({piece:cell.piece?{...cell.piece}:null}))),
    ball:{...G.ball},carrier:G.carrier?{...G.carrier}:null,turn:G.turn
  };
}
function restoreState(s){G.board=s.board;G.ball=s.ball;G.carrier=s.carrier;G.turn=s.turn;}

function applyMoveToState(fr,fc,tr,tc){
  const pc=G.board[fr][fc].piece;if(!pc)return false;
  const tgt=G.board[tr][tc].piece;
  if(tgt&&tgt.type==='K')return'king';
  const wasCarryingBefore=G.carrier&&G.carrier.r===fr&&G.carrier.c===fc;
  if(G.carrier&&G.carrier.r===tr&&G.carrier.c===tc){G.carrier=null;G.ball={r:tr,c:tc};}
  G.board[tr][tc].piece=pc;G.board[fr][fc].piece=null;
  if(G.carrier&&G.carrier.r===fr&&G.carrier.c===fc){G.carrier={r:tr,c:tc};G.ball={r:tr,c:tc};}
  if(!G.carrier&&(G.ball.r===tr&&G.ball.c===tc||isCenterCell(tr,tc)&&isCenterCell(G.ball.r,G.ball.c)))G.carrier={r:tr,c:tc};
  if(pc.type==='P'){
    if((pc.team==='p1'&&tr===0)||(pc.team==='p2'&&tr===7))G.board[tr][tc].piece={type:'Q',team:pc.team};
  }
  const goalRow=pc.team==='p1'?P1_GOAL_ROW:P2_GOAL_ROW;
  if(wasCarryingBefore&&G.carrier&&G.carrier.r===tr&&G.carrier.c===tc&&G.board[tr][tc].piece?.team===pc.team){
    if(tr===goalRow&&GOAL_COLS.includes(tc))return'goal';
  }
  return true;
}

function applyPassToState(fr,fc,tr,tc){
  const pc=G.board[fr][fc].piece;if(!pc||!G.carrier||G.carrier.r!==fr||G.carrier.c!==fc)return false;
  const tgt=G.board[tr][tc].piece;
  if(tgt&&tgt.team!==pc.team){G.carrier={r:tr,c:tc};G.ball={r:tr,c:tc};return'intercept';}
  G.ball={r:tr,c:tc};G.carrier=tgt?{r:tr,c:tc}:null;
  const goalRow=pc.team==='p1'?P1_GOAL_ROW:P2_GOAL_ROW;
  if(G.carrier&&tr===goalRow&&GOAL_COLS.includes(tc))return'goal';
  return true;
}

function isInCheck(team){
  let kr=-1,kc=-1;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const p=G.board[r][c]?.piece;
    if(p?.type==='K'&&p.team===team){kr=r;kc=c;break;}
  }
  if(kr<0)return false;
  const opp=team==='p1'?'p2':'p1';
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const p=G.board[r][c]?.piece;
    if(p?.team===opp&&getMoves(r,c).some(m=>m.r===kr&&m.c===kc))return true;
  }
  return false;
}

function isLoudMove(mv,team){
  const goalRow=team==='p1'?P1_GOAL_ROW:P2_GOAL_ROW;
  const isCarrier=G.carrier&&G.carrier.r===mv.fr&&G.carrier.c===mv.fc;
  if(isCarrier&&mv.tr===goalRow&&GOAL_COLS.includes(mv.tc))return true;
  const tgt=G.board[mv.tr]?.[mv.tc]?.piece;
  if(tgt)return true;
  if(mv.type==='pass')return true;
  if(!G.carrier&&(G.ball.r===mv.tr&&G.ball.c===mv.tc||isCenterCell(mv.tr,mv.tc)&&isCenterCell(G.ball.r,G.ball.c)))return true;
  const pc=G.board[mv.fr]?.[mv.fc]?.piece;
  if(pc?.type==='P'&&(mv.tr===0||mv.tr===7))return true;
  return false;
}

// ──── FOUR-TIER EVALUATION (hybrid: football-dominant + chess-refined) ─────
// Football terms (ball, scoring, tackling) dominate the score at 10x+ the
// weight of chess terms.  PST, pawn structure, and king safety are kept at
// light weights so the AI plays well even in quiet "chess-like" phases.

function evaluate(team,level){
  const opp=team==='p1'?'p2':'p1';
  const aiGoal=team==='p1'?P1_GOAL_ROW:P2_GOAL_ROW;
  const oppGoal=team==='p1'?P2_GOAL_ROW:P1_GOAL_ROW;
  let score=0;

  const aiHasBall=G.carrier&&G.board[G.carrier.r]?.[G.carrier.c]?.piece?.team===team;
  const oppHasBall=G.carrier&&G.board[G.carrier.r]?.[G.carrier.c]?.piece?.team===opp;
  const ballLoose=!G.carrier;

  // Cache move sets for all pieces (reused across passes)
  const mc={};
  let aiKingR=-1,aiKingC=-1,oppKingR=-1,oppKingC=-1;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const p=G.board[r][c]?.piece;if(!p)continue;
    mc[r+','+c]=getMoves(r,c);
    if(p.type==='K'){if(p.team===team){aiKingR=r;aiKingC=c;}else{oppKingR=r;oppKingC=c;}}
  }
  const hasMove=(r,c,tr,tc)=>mc[r+','+c]?.some(m=>m.r===tr&&m.c===tc);

  // ═════════════════════════════════════════════════════════════════════════
  // FOOTBALL TERMS (10x weight — these win the game)
  // ═════════════════════════════════════════════════════════════════════════

  // ── 0: Ball possession (ALL TIERS) ──
  if(aiHasBall)score+=12000;
  else if(oppHasBall)score-=12000;

  // ── 1: Scoring threats (ALL TIERS) ──
  if(aiHasBall){
    const cr=G.carrier.r,cc=G.carrier.c;
    score+=(12-distToGoal(cr,cc,team))*600;
    if(mc[cr+','+cc]?.some(m=>m.r===aiGoal&&GOAL_COLS.includes(m.c)))score+=50000;
    const pts=getPassTargets(cr,cc);
    for(const pt of pts){
      if(pt.r===aiGoal&&GOAL_COLS.includes(pt.c))score+=8000;
      const ally=G.board[pt.r]?.[pt.c]?.piece;
      if(ally&&ally.team===team&&distToGoal(pt.r,pt.c,team)<=4)score+=(8-distToGoal(pt.r,pt.c,team))*400;
    }
  } else if(oppHasBall){
    const cr=G.carrier.r,cc=G.carrier.c;
    const d=distToGoal(cr,cc,opp);
    score-=(12-d)*600;
    if(mc[cr+','+cc]?.some(m=>m.r===oppGoal&&GOAL_COLS.includes(m.c)))score-=50000;
  }

  // ── 2: Loose ball race (ALL TIERS) ──
  if(ballLoose){
    const br=G.ball.r,bc=G.ball.c;
    const ballCenter=isCenterCell(br,bc);
    const targetCells=ballCenter?CENTER_CELLS:[[br,bc]];
    let myBest=999,oppBest=999;
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      const p=G.board[r][c]?.piece;if(!p)continue;
      const d=Math.min(...targetCells.map(([tr,tc])=>Math.abs(r-tr)+Math.abs(c-tc)));
      if(p.team===team)myBest=Math.min(myBest,d);else oppBest=Math.min(oppBest,d);
    }
    score+=(oppBest-myBest)*300;
    if(myBest<oppBest)score+=1500;
    if(myBest<=1)score+=4000;
    if(myBest===0)score+=6000;
  }

  // ── 3: Material (ALL TIERS) ──
  let myMat=0,oppMat=0;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const p=G.board[r][c]?.piece;if(!p)continue;
    if(p.team===team)myMat+=PIECE_VAL[p.type];else oppMat+=PIECE_VAL[p.type];
  }
  score+=(myMat-oppMat)*(level>=2?10:8);

  // ── 3b: Center control (ALL TIERS, simple for Beginner) ──
  for(let r=2;r<=5;r++)for(let c=2;c<=5;c++){
    const p=G.board[r][c]?.piece;if(!p)continue;
    if(p.team===team)score+=level>=2?15:8;
    else score-=level>=2?15:8;
  }

  // ── 4: Tackling & carrier safety (Intermediate+) ──
  if(level>=2){
    if(oppHasBall){
      let tacklers=0,distToCarrier=999;
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
        if(G.board[r][c].piece?.team===team){
          if(hasMove(r,c,G.carrier.r,G.carrier.c))tacklers++;
          distToCarrier=Math.min(distToCarrier,Math.abs(r-G.carrier.r)+Math.abs(c-G.carrier.c));
        }
      }
      score+=tacklers*(level>=3?2500:1500);
      if(distToCarrier<=1)score+=4000;
    }
    if(aiHasBall){
      let threats=0,defenders=0;
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
        if(G.board[r][c].piece?.team===opp&&hasMove(r,c,G.carrier.r,G.carrier.c))threats++;
        if(G.board[r][c].piece?.team===team&&!(r===G.carrier.r&&c===G.carrier.c)&&hasMove(r,c,G.carrier.r,G.carrier.c))defenders++;
      }
      score-=threats*2000;
      if(threats>defenders)score-=(threats-defenders)*3000;
    }
    if(ballLoose){
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
        const p=G.board[r][c]?.piece;if(!p)continue;
        const d=Math.abs(r-G.ball.r)+Math.abs(c-G.ball.c);
        if(p.team===team)score+=Math.max(0,8-d)*20;
        else score-=Math.max(0,8-d)*20;
      }
    }

    // ── 4b: Hanging piece detection (Intermediate+) ──
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      const p=G.board[r][c]?.piece;if(!p||p.type==='K')continue;
      const isMy=p.team===team;
      let atk=0,def=0;
      for(let r2=0;r2<ROWS;r2++)for(let c2=0;c2<COLS;c2++){
        const p2=G.board[r2][c2]?.piece;if(!p2||!hasMove(r2,c2,r,c))continue;
        if(p2.team===team)def++;else atk++;
      }
      const excess=atk-def;
      if(excess>0){
        const hv=PIECE_VAL[p.type]*Math.min(excess,5);
        if(isMy)score-=hv;else score+=hv;
      }
    }
  }

  // ── 5: Goal defense (Intermediate+) ──
  if(level>=2){
    if(oppHasBall){
      let blockers=0;
      const br=G.carrier.r;
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
        if(G.board[r][c].piece?.team!==team)continue;
        const towardGoal=team==='p1'?r<br:r>br;
        const nearCol=Math.abs(c-GOAL_COLS[0])<=1||Math.abs(c-GOAL_COLS[1])<=1;
        if(towardGoal&&nearCol)blockers++;
      }
      score+=blockers*500;
    }
    for(const gc of GOAL_COLS){
      const gRow=team==='p1'?P1_GOAL_ROW+1:P2_GOAL_ROW-1;
      for(let r=0;r<=gRow;r++){
        const p=G.board[r][gc]?.piece;
        if(p?.team===team)score+=p.type==='K'?600:250;
      }
    }
  }

  // ── 6: Advancement & carrier support (Advanced+) ──
  if(level>=3){
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      const p=G.board[r][c]?.piece;if(!p||p.type==='K')continue;
      const adv=team==='p1'?(ROWS-1-r):r;
      if(p.team===team)score+=adv*25;else score-=adv*25;
    }
    if(aiHasBall){for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      if(G.board[r][c].piece?.team===team&&!(r===G.carrier.r&&c===G.carrier.c)){
        const d=Math.abs(r-G.carrier.r)+Math.abs(c-G.carrier.c);
        if(d<=2)score+=200;else if(d<=3)score+=100;
        if(team==='p1'?r<G.carrier.r:r>G.carrier.r)score+=150;
      }
    }}
    const atkRow=team==='p1'?5:2;
    for(const dc of[2,3,4,5]){const p=G.board[atkRow][dc]?.piece;if(p?.team===team)score+=p.type==='P'?120:180;}
  }

  // ═════════════════════════════════════════════════════════════════════════
  // CHESS TERMS (light weight — refinement only)
  // ═════════════════════════════════════════════════════════════════════════

  // ── 7a: PST (Intermediate+) ──
  if(level>=2){
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      const p=G.board[r][c]?.piece;if(!p)continue;
      const pst=getPST(p.type,p.team,r,c);
      if(p.team===team)score+=pst;else score-=pst;
    }
  }

  // ── 7b: Mobility (Intermediate+) ──
  if(level>=2){
    let myMob=0,oppMob=0;
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      const p=G.board[r][c]?.piece;if(!p)continue;
      const key=r+','+c;
      let cnt=mc[key]?.length||0;
      if(G.carrier&&G.carrier.r===r&&G.carrier.c===c&&p.team===team)cnt+=getPassTargets(r,c).length;
      if(p.team===team)myMob+=cnt;else oppMob+=cnt;
    }
    score+=(myMob-oppMob)*4;
  }

  // ── 7c: King attacks (Intermediate+) ──
  if(level>=2){
    if(oppKingR>=0){for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      if(G.board[r][c].piece?.team===team&&hasMove(r,c,oppKingR,oppKingC))score+=400;
    }}
    if(aiKingR>=0){for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      if(G.board[r][c].piece?.team===opp&&hasMove(r,c,aiKingR,aiKingC))score-=400;
    }}
    if(aiKingR>=0){
      let shield=0;
      const dir=team==='p1'?1:-1;
      for(let dc=-1;dc<=1;dc++){
        const sr=aiKingR+dir,sc=aiKingC+dc;
        if(inB(sr,sc)&&G.board[sr][sc]?.piece?.team===team&&G.board[sr][sc]?.piece?.type==='P')shield++;
      }
      score+=shield*40;
    }
  }

  // ── 7d: Pawn structure & promotion (Advanced+) ──
  if(level>=3){
    const pawnCols={};
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      const p=G.board[r][c]?.piece;if(!p||p.type!=='P')continue;
      const ck=c+'_'+(p.team===team?'ai':'opp');
      if(!pawnCols[ck])pawnCols[ck]={count:0,rows:[]};
      pawnCols[ck].count++;pawnCols[ck].rows.push(r);
    }
    for(let c=0;c<COLS;c++){
      const ai=pawnCols[c+'_ai'];const op=pawnCols[c+'_opp'];
      if(ai){score-=Math.max(0,ai.count-1)*15;}
      if(op){score+=Math.max(0,op.count-1)*15;}
    }
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      const p=G.board[r][c]?.piece;if(!p||p.type!=='P')continue;
      const dProm=p.team==='p1'?r:(7-r);
      if(dProm<=2){const bonus=[200,120,50][dProm];if(p.team===team)score+=bonus;else score-=bonus;}
    }
    if(aiKingR>=0&&oppKingR>=0){
      const aiDist=Math.abs(aiKingR-oppKingR)+Math.abs(aiKingC-oppKingC);
      if(aiDist<=3)score+=300;
    }
  }

  // ── 8: Master-level vision (Master only) ──
  if(level>=4){
    if(oppHasBall){
      let interceptors=0;
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
        if(G.board[r][c].piece?.team!==team)continue;
        const ahead=team==='p1'?r<G.carrier.r:r>G.carrier.r;
        const nearLane=Math.abs(c-G.carrier.c)<=2;
        if(ahead&&nearLane)interceptors++;
      }
      score+=interceptors*400;
    }
    if(aiHasBall){
      const pts=getPassTargets(G.carrier.r,G.carrier.c);
      for(const pt of pts){
        const ally=G.board[pt.r]?.[pt.c]?.piece;
        if(ally&&ally.team===team)score+=Math.max(0,12-distToGoal(pt.r,pt.c,team))*150;
      }
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
        if(G.board[r][c].piece?.team===team&&!(r===G.carrier.r&&c===G.carrier.c)){
          if(distToGoal(r,c,team)<=2)score+=1000;
        }
      }
    }
    if(ballLoose){
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
        const p=G.board[r][c]?.piece;if(!p||p.team!==team)continue;
        const d=Math.abs(r-G.ball.r)+Math.abs(c-G.ball.c);
        if(d<=2)score+=300;
      }
    }
    for(const[cr,cc]of CENTER_CELLS){
      const p=G.board[cr][cc]?.piece;
      if(p){if(p.team===team)score+=30;else score-=30;}
    }
  }

  return score;
}

// Convenience wrappers for each level
function evalTier(t){return function(team){return evaluate(team,t);};}
const evaluateBeginner=evalTier(1);
const evaluateIntermediate=evalTier(2);
const evaluateAdvanced=evalTier(3);
const evaluateMaster=evalTier(4);

// ──── LEVEL CONFIG ─────────────────────────────────────────────────────────
// All tunable constants grouped here for calibration.
const LEVELS={
  beginner:{
    name:'Beginner',elo:500,
    maxDepth:2,qsDepth:0,aggressiveLMR:false,
    nullMove:false,
    blunderRate:0.40,     // 40% chance to pick a suboptimal move
    blunderThreshold:200, // centipawns: consider alternatives within this range
    evalFn:evaluateBeginner
  },
  intermediate:{
    name:'Intermediate',elo:1200,
    maxDepth:4,qsDepth:2,aggressiveLMR:false,
    nullMove:false,
    blunderRate:0.12,     // 12% chance when alternatives are close
    blunderThreshold:80,
    evalFn:evaluateIntermediate
  },
  advanced:{
    name:'Advanced',elo:2200,
    maxDepth:10,qsDepth:3,aggressiveLMR:true,
    nullMove:true,
    blunderRate:0,        // no artificial blunders
    blunderThreshold:0,
    evalFn:evaluateAdvanced
  },
  master:{
    name:'Master',elo:3500,
    maxDepth:16,qsDepth:2,aggressiveLMR:true,
    nullMove:true,
    blunderRate:0,
    blunderThreshold:0,
    evalFn:evaluateMaster
  }
};

// ──── SEARCH UTILITIES ─────────────────────────────────────────────────────
let _killerMoves=[],_historyTable={};
function resetSearchTables(){
  _killerMoves=new Array(20);for(let i=0;i<20;i++)_killerMoves[i]=null;
  _historyTable={};
}

function orderMoves(moves,team,depth,ttBestMove,levelConfig){
  const goalRow=team==='p1'?P1_GOAL_ROW:P2_GOAL_ROW;
  const isCarrying=G.carrier&&G.board[G.carrier.r]?.[G.carrier.c]?.piece?.team===team;
  const killer=_killerMoves[depth]||null;
  return moves.map(mv=>{
    let pri=0;
    if(isCarrying&&G.carrier.r===mv.fr&&G.carrier.c===mv.fc&&mv.tr===goalRow&&GOAL_COLS.includes(mv.tc))pri+=100000;
    const tgt=G.board[mv.tr]?.[mv.tc]?.piece;
    if(tgt?.type==='K')pri+=90000;
    if(tgt&&tgt.team!==team){
      pri+=PIECE_VAL[tgt.type]||0;
      const attackerVal=PIECE_VAL[G.board[mv.fr]?.[mv.fc]?.piece?.type||'P']||100;
      pri+=2000-attackerVal; // MVV-LVA
    }
    if(!G.carrier&&(G.ball.r===mv.tr&&G.ball.c===mv.tc||isCenterCell(mv.tr,mv.tc)&&isCenterCell(G.ball.r,G.ball.c)))pri+=5000;
    if(G.carrier&&G.carrier.r===mv.fr&&G.carrier.c===mv.fc){
      pri+=1000+(team==='p1'?(mv.fr-mv.tr):(mv.tr-mv.fr))*200;
    }
    if(G.carrier&&mv.tr===G.carrier.r&&mv.tc===G.carrier.c)pri+=30000;
    if(mv.type==='pass'&&mv.tr===goalRow&&GOAL_COLS.includes(mv.tc))pri+=80000;
    if(killer&&mv.fr===killer.fr&&mv.fc===killer.fc&&mv.tr===killer.tr&&mv.tc===killer.tc)pri+=10000;
    const hk=mv.fr+','+mv.fc+','+mv.tr+','+mv.tc;
    if(_historyTable[hk])pri+=Math.min(_historyTable[hk],10000);
    if(ttBestMove&&mv.fr===ttBestMove.fr&&mv.fc===ttBestMove.fc&&mv.tr===ttBestMove.tr&&mv.tc===ttBestMove.tc)pri+=25000;
    return{...mv,pri};
  }).sort((a,b)=>b.pri-a.pri);
}

// ──── TRANSPOSITION TABLE ──────────────────────────────────────────────────
// Entries persist across moves (no gen-based invalidation) to warm-start
// every search.  Eviction drops the oldest 25% when full.
const _ttSize=1000000;
let _tt=new Map();
const _zRand=[];
function rand64(){let r=0;for(let i=0;i<6;i++)r=(r<<10)^(Math.random()*1024|0);return r;}
function initZobrist(){
  if(_zRand.length)return;
  for(let i=0;i<768;i++)_zRand.push(rand64());
  for(let i=0;i<65;i++)_zRand.push(rand64());
  for(let i=0;i<65;i++)_zRand.push(rand64());
  _zRand.push(rand64());
}
function zobristKey(sideToMove){
  if(!_zRand.length)initZobrist();
  let h=0;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const p=G.board[r][c]?.piece;
    if(p){const ti={'K':0,'Q':1,'R':2,'B':3,'N':4,'P':5}[p.type];const t=p.team==='p1'?0:1;h^=_zRand[(ti*2+t)*64+r*8+c];}
  }
  if(G.ball)h^=_zRand[768+G.ball.r*8+G.ball.c];else h^=_zRand[832];
  if(G.carrier)h^=_zRand[833+G.carrier.r*8+G.carrier.c];else h^=_zRand[897];
  if((sideToMove||G.turn)==='p2')h^=_zRand[898];
  return h;
}
function storeTT(h,depth,score,flag,mv){
  if(_tt.size>=_ttSize&&!_tt.has(h)){
    let del=0;
    for(const[k]of _tt){
      _tt.delete(k);
      if(++del>_ttSize>>2)break;
    }
  }
  _tt.set(h,{h,depth,score,flag,mv});
}
function probeTT(h,depth,alpha,beta){
  const e=_tt.get(h);if(!e||e.h!==h||e.depth<depth)return null;
  if(e.flag==='e')return{score:e.score,mv:e.mv};
  if(e.flag==='l'&&e.score>=beta)return{score:e.score,mv:e.mv,cut:true};
  if(e.flag==='u'&&e.score<=alpha)return{score:alpha,mv:null};
  if(e.flag==='l'||e.flag==='u')return{score:e.score,mv:e.mv,hint:true};
  return null;
}

// ──── QUIESCENCE SEARCH ────────────────────────────────────────────────────
function quiesce(alpha,beta,maximizing,aiTeam,qdepth,levelConfig){
  if(Date.now()>_searchDeadline)return evaluate(aiTeam);
  const standPat=evaluate(aiTeam);
  if(qdepth<=0)return standPat;
  const maxGain=1000;
  if(maximizing&&standPat+maxGain<=alpha)return alpha;
  if(!maximizing&&standPat-maxGain>=beta)return beta;
  if(maximizing){if(standPat>=beta)return beta;if(standPat>alpha)alpha=standPat;}
  else{if(standPat<=alpha)return alpha;if(standPat<beta)beta=standPat;}
  const team=maximizing?aiTeam:(aiTeam==='p1'?'p2':'p1');
  const moves=getAllMoves(team).filter(mv=>isLoudMove(mv,team));
  const ordered=orderMoves(moves,team,0,null,levelConfig);
  for(const mv of ordered.slice(0,12)){
    const snap=cloneState();
    const res=mv.type==='pass'?applyPassToState(mv.fr,mv.fc,mv.tr,mv.tc):applyMoveToState(mv.fr,mv.fc,mv.tr,mv.tc);
    if(res===false){restoreState(snap);continue;}
    let score;
    if(res==='goal')score=maximizing?999999:-999999;
    else if(res==='king')score=maximizing?900000:-900000;
    else score=quiesce(alpha,beta,!maximizing,aiTeam,qdepth-1,levelConfig);
    restoreState(snap);
    if(maximizing){if(score>alpha)alpha=score;if(alpha>=beta)return beta;}
    else{if(score<beta)beta=score;if(beta<=alpha)return alpha;}
  }
  return maximizing?alpha:beta;
}

// ──── ALPHA-BETA SEARCH ────────────────────────────────────────────────────
let _searchDeadline=Infinity;

function alphaBeta(depth,alpha,beta,maximizing,aiTeam,levelConfig){
  if(Date.now()>_searchDeadline)return{score:evaluate(aiTeam),move:null};
  const team=maximizing?aiTeam:(aiTeam==='p1'?'p2':'p1');
  if(depth===0)return{score:quiesce(alpha,beta,maximizing,aiTeam,levelConfig.qsDepth,levelConfig),move:null};

  const hkey=zobristKey(team);
  const ttHit=probeTT(hkey,depth,alpha,beta);
  if(ttHit){
    if(ttHit.cut)return{score:ttHit.score,move:ttHit.mv||null};
    if(ttHit.score!==undefined&&!ttHit.hint)return{score:ttHit.score,move:ttHit.mv||null};
  }
  const ttBestMove=ttHit&&ttHit.mv?ttHit.mv:null;

  const inCheck=isInCheck(team);
  const baseExt=inCheck?1:0; // check extension

  // Null-move pruning (skip if not in check and mid/late game)
  if(levelConfig.nullMove&&!inCheck&&depth>=3&&depth<=14){
    let pc=0;for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(G.board[r][c]?.piece)pc++;
    if(pc>4){
      const ns=cloneState();G.turn=team==='p1'?'p2':'p1';
      const rFactor=depth>=5?3:2;
      const nr=alphaBeta(depth-1-baseExt-rFactor,alpha,beta,!maximizing,aiTeam,levelConfig);
      restoreState(ns);
      if(nr.score>=beta)return{score:beta,move:null};
    }
  }

  const moves=getAllMoves(team);
  if(!moves.length){const s=evaluate(aiTeam);storeTT(hkey,depth,s,'e',null);return{score:s,move:null};}
  const ordered=orderMoves(moves,team,depth,ttBestMove,levelConfig);
  let bestMove=ordered[0]||null;
  const staticEval=evaluate(aiTeam);
  const origAlpha=alpha,origBeta=beta;

  if(maximizing){
    let best=-Infinity;let cutoff=false;
    for(let i=0;i<ordered.length;i++){
      if(Date.now()>_searchDeadline)return{score:best,move:bestMove};
      const mv=ordered[i];
      const isCapture=!!G.board[mv.tr]?.[mv.tc]?.piece;
      const snap=cloneState();
      const res=mv.type==='pass'?applyPassToState(mv.fr,mv.fc,mv.tr,mv.tc):applyMoveToState(mv.fr,mv.fc,mv.tr,mv.tc);
      if(res===false){restoreState(snap);continue;}
      if(!inCheck&&!isCapture&&depth<=3&&i>=2&&res===true){
        const margin=depth*200;
        if(staticEval+margin<=alpha){restoreState(snap);continue;}
      }
      let reduction=0;
      if(depth>=2&&!isCapture&&i>=2&&res===true&&levelConfig.aggressiveLMR){
        reduction=i>=6?2:1;
      }
      const moveExt=baseExt+((G.carrier&&G.carrier.r===mv.fr&&G.carrier.c===mv.fc)||(!G.carrier&&(G.ball.r===mv.tr&&G.ball.c===mv.tc||isCenterCell(mv.tr,mv.tc)&&isCenterCell(G.ball.r,G.ball.c)))?1:0);
      let score;
      if(res==='goal')score=999999-(10-depth)*100;
      else if(res==='king')score=900000-(10-depth)*100;
      else if(res==='intercept'){const r2=alphaBeta(Math.max(0,depth-1+moveExt-reduction),alpha,beta,false,aiTeam,levelConfig);score=r2.score-50;}
      else{
        const r2=alphaBeta(Math.max(0,depth-1+moveExt-reduction),alpha,beta,false,aiTeam,levelConfig);
        score=r2.score;
        if(reduction>0&&r2.score>=alpha){
          const r3=alphaBeta(Math.max(0,depth-1+moveExt),alpha,beta,false,aiTeam,levelConfig);
          score=r3.score;
        }
      }
      restoreState(snap);
      if(score>best){best=score;bestMove=mv;}
      alpha=Math.max(alpha,best);
      if(beta<=alpha){
        cutoff=true;
        if(!isCapture){
          _killerMoves[depth]=mv;
          const khkey=mv.fr+','+mv.fc+','+mv.tr+','+mv.tc;
          _historyTable[khkey]=(_historyTable[khkey]||0)+depth*depth;
        }
        break;
      }
    }
    storeTT(hkey,depth,best,cutoff?'l':'e',bestMove);
    return{score:best,move:bestMove};
  } else {
    let best=Infinity;let cutoff=false;
    for(let i=0;i<ordered.length;i++){
      if(Date.now()>_searchDeadline)return{score:best,move:bestMove};
      const mv=ordered[i];
      const isCapture=!!G.board[mv.tr]?.[mv.tc]?.piece;
      const snap=cloneState();
      const res=mv.type==='pass'?applyPassToState(mv.fr,mv.fc,mv.tr,mv.tc):applyMoveToState(mv.fr,mv.fc,mv.tr,mv.tc);
      if(res===false){restoreState(snap);continue;}
      if(!inCheck&&!isCapture&&depth<=3&&i>=2&&res===true){
        const margin=depth*200;
        if(staticEval-margin>=beta){restoreState(snap);continue;}
      }
      let reduction=0;
      if(depth>=2&&!isCapture&&i>=2&&res===true&&levelConfig.aggressiveLMR){
        reduction=i>=6?2:1;
      }
      const moveExt=baseExt+((G.carrier&&mv.tr===G.carrier.r&&mv.tc===G.carrier.c)||(!G.carrier&&(G.ball.r===mv.tr&&G.ball.c===mv.tc||isCenterCell(mv.tr,mv.tc)&&isCenterCell(G.ball.r,G.ball.c)))?1:0);
      let score;
      if(res==='goal')score=-999999+(10-depth)*100;
      else if(res==='king')score=-900000+(10-depth)*100;
      else if(res==='intercept'){const r2=alphaBeta(Math.max(0,depth-1+moveExt-reduction),alpha,beta,true,aiTeam,levelConfig);score=r2.score+50;}
      else{
        const r2=alphaBeta(Math.max(0,depth-1+moveExt-reduction),alpha,beta,true,aiTeam,levelConfig);
        score=r2.score;
        if(reduction>0&&r2.score<=beta){
          const r3=alphaBeta(Math.max(0,depth-1+moveExt),alpha,beta,true,aiTeam,levelConfig);
          score=r3.score;
        }
      }
      restoreState(snap);
      if(score<best){best=score;bestMove=mv;}
      beta=Math.min(beta,best);
      if(beta<=alpha){
        cutoff=true;
        if(!isCapture){
          _killerMoves[depth]=mv;
          const khkey=mv.fr+','+mv.fc+','+mv.tr+','+mv.tc;
          _historyTable[khkey]=(_historyTable[khkey]||0)+depth*depth;
        }
        break;
      }
    }
    storeTT(hkey,depth,best,cutoff?'u':'e',bestMove);
    return{score:best,move:bestMove};
  }
}

// ──── ITERATIVE DEEPENING (1-second enforcement) ──────────────────────────
function iterativeDeepen(team,levelConfig,timeBudgetMs){
  initZobrist();
  _searchDeadline=Date.now()+timeBudgetMs;
  resetSearchTables();
  let bestMove=null,bestScore=-Infinity;
  const maxDepth=levelConfig.maxDepth;
  let prevScore=0;
  for(let depth=2;depth<=maxDepth;depth++){
    if(Date.now()>_searchDeadline)break;
    let alpha=-Infinity,beta=Infinity;
    if(depth>=4&&prevScore>-50000&&prevScore<50000&&levelConfig.elo>=1200){
      alpha=prevScore-(levelConfig.elo>=3500?100:150);beta=prevScore+(levelConfig.elo>=3500?100:150);
    }
    let result=alphaBeta(depth,alpha,beta,true,team,levelConfig);
    if(result.score<=alpha||result.score>=beta){
      result=alphaBeta(depth,-Infinity,Infinity,true,team,levelConfig);
    }
    if(result.move){bestMove=result.move;bestScore=result.score;prevScore=result.score;}
    if(bestScore>=990000)break;
    // Check time after each depth — enforce 1s cap strictly
    if(Date.now()>_searchDeadline)break;
  }
  return bestMove;
}

// ──── BLUNDER INJECTION ────────────────────────────────────────────────────
// For Beginner and Intermediate: after the search returns a best move,
// inject a plausible-looking mistake with configurable probability.
function pickMoveWithBlunders(bestMove,allMoves,levelConfig,team){
  if(!bestMove||!allMoves.length)return bestMove;
  if(allMoves.length<=1)return bestMove;

  // Compute 1-ply evaluation for all moves
  const scoredMoves=[];
  for(const mv of allMoves){
    const snap=cloneState();
    const res=mv.type==='pass'?applyPassToState(mv.fr,mv.fc,mv.tr,mv.tc):applyMoveToState(mv.fr,mv.fc,mv.tr,mv.tc);
    if(res===false){restoreState(snap);continue;}
    let sc;
    if(res==='goal')sc=99999;
    else if(res==='king')sc=90000;
    else sc=levelConfig.evalFn(team);
    restoreState(snap);
    scoredMoves.push({...mv,score:sc});
  }
  scoredMoves.sort((a,b)=>b.score-a.score);
  if(!scoredMoves.length)return bestMove;

  const topScore=scoredMoves[0].score;

  // For levels without blunder injection: safety net — if the search's best
  // move is catastrophically worse than the best 1-ply move, trust 1-ply.
  if(levelConfig.blunderRate<=0){
    const best1ply=scoredMoves[0];
    const searchBestEval=scoredMoves.find(m=>m.fr===bestMove.fr&&m.fc===bestMove.fc&&m.tr===bestMove.tr&&m.tc===bestMove.tc);
    if(searchBestEval&&topScore-searchBestEval.score>1500)return best1ply;
    return bestMove;
  }

  // Blunder injection for Beginner/Intermediate
  const plausible=scoredMoves.filter(m=>topScore-m.score<=levelConfig.blunderThreshold&&
    m.score>=topScore-2000);
  if(Math.random()<levelConfig.blunderRate){
    if(plausible.length>=2){
      const weights=plausible.map((_,i)=>plausible.length-i);
      const total=weights.reduce((a,b)=>a+b,0);
      let r=Math.random()*total;
      for(let i=0;i<plausible.length;i++){
        r-=weights[i];
        if(r<=0)return plausible[i];
      }
    }
  }
  return scoredMoves[0];
}

// ──── SHAKE-AND-BAKE: 1-ply greedy fallback (for Beginner) ────────────────
function greedyOnePly(team,levelConfig){
  const moves=getAllMoves(team);
  if(!moves.length)return null;
  let best=-Infinity,bestMv=null;
  for(const mv of moves){
    const snap=cloneState();
    const res=mv.type==='pass'?applyPassToState(mv.fr,mv.fc,mv.tr,mv.tc):applyMoveToState(mv.fr,mv.fc,mv.tr,mv.tc);
    if(res===false){restoreState(snap);continue;}
    let sc;
    if(res==='goal')sc=99999;
    else if(res==='king')sc=90000;
    else sc=levelConfig.evalFn(team);
    restoreState(snap);
    if(sc>best){best=sc;bestMv=mv;}
  }
  return bestMv;
}

// ──── MAIN ENTRY POINT ─────────────────────────────────────────────────────
self.onmessage=function(e){
  // Self-play harness
  if(e.data&&e.data.type==='selfplay'){
    runSelfPlay(e.data);
    return;
  }

  const{board,ball,carrier,turn,aiTeam,aiDifficulty}=e.data;
  G.board=board;G.ball=ball;G.carrier=carrier;G.turn=turn;G.aiTeam=aiTeam;G.aiDifficulty=aiDifficulty;

  // Map difficulty string to level config (accept both old and new names)
  const levelMap={
    beginner:LEVELS.beginner,easy:LEVELS.beginner,
    intermediate:LEVELS.intermediate,medium:LEVELS.intermediate,
    advanced:LEVELS.advanced,hard:LEVELS.advanced,
    master:LEVELS.master
  };
  const levelConfig=levelMap[aiDifficulty]||LEVELS.beginner;

  // ── Zero-search override: immediate goal ──
  const _gr=aiTeam==='p1'?P1_GOAL_ROW:P2_GOAL_ROW;
  if(G.carrier&&G.board[G.carrier.r]?.[G.carrier.c]?.piece?.team===aiTeam){
    const cr=G.carrier.r,cc=G.carrier.c;
    for(const m of getMoves(cr,cc)){
      if(m.r===_gr&&GOAL_COLS.includes(m.c)){
        self.postMessage({move:{fr:cr,fc:cc,tr:m.r,tc:m.c,type:'move'}});
        return;
      }
    }
    for(const m of getPassTargets(cr,cc)){
      if(m.r===_gr&&GOAL_COLS.includes(m.c)){
        self.postMessage({move:{fr:cr,fc:cc,tr:m.r,tc:m.c,type:'pass'}});
        return;
      }
    }
  }

  let mv=null;
  try{

    // Run iterative deepening (all levels, 1s max)
    mv=iterativeDeepen(aiTeam,levelConfig,1000);

    // Post-search verification (all levels) — prevents 1-ply blunders
    if(mv){
      const all=getAllMoves(aiTeam);
      const selected=pickMoveWithBlunders(mv,all,levelConfig,aiTeam);
      if(selected)mv=selected;
    }

    // Safety fallback
    if(!mv){
      const fallback=orderMoves(getAllMoves(aiTeam),aiTeam,0,null,levelConfig);
      mv=fallback[0]||null;
    }
  } catch(err){
    mv=null;
    // Last resort: legal random move
    const all=getAllMoves(aiTeam);
    if(all.length)mv=all[Math.floor(Math.random()*all.length)];
  }
  self.postMessage({move:mv});
};

// ──── SELF-PLAY CALIBRATION HARNESS ────────────────────────────────────────
// Usage: send {type:'selfplay', white:'advanced', black:'intermediate', games:100}
// Returns win/loss/draw counts and estimated Elo difference.
// Runs games silently (no UI updates), respecting 1-second cap per move.

function runSelfPlay(data){
  const totalGames=data.games||50;
  let firstBotWins=0,secondBotWins=0,draws=0;
  const firstBot=LEVELS[data.white]||LEVELS.beginner;
  const secondBot=LEVELS[data.black]||LEVELS.beginner;

  for(let g=0;g<totalGames;g++){
    // Alternate which bot plays first to cancel first-move advantage
    const whiteLevel=g%2===0?firstBot:secondBot;
    const blackLevel=g%2===0?secondBot:firstBot;

    // Initialize fresh board
    const board=Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>{
      if(r===0||r===7){
        if(c===3||c===4)return{piece:{type:'Q',team:r===0?'p2':'p1'}};
        if(c===0||c===7)return{piece:{type:'R',team:r===0?'p2':'p1'}};
        if(c===1||c===6)return{piece:{type:'N',team:r===0?'p2':'p1'}};
        if(c===2||c===5)return{piece:{type:'B',team:r===0?'p2':'p1'}};
      }
      if(r===1)return{piece:{type:'P',team:'p2'}};
      if(r===6)return{piece:{type:'P',team:'p1'}};
      return{piece:null};
    }));
    // Add kings
    board[0][4].piece={type:'K',team:'p2'};
    board[7][3].piece={type:'K',team:'p1'};

    let ball={r:4,c:3},carrier=null,turn='p1';
    G.board=board;G.ball=ball;G.carrier=carrier;G.turn=turn;

    let moves=0,firstIsWhite=g%2===0;
    while(moves<200){
      const team=turn;
      const level=team==='p1'?whiteLevel:blackLevel;

      // Check for king capture (in the current board state)
      let p1king=false,p2king=false;
      for(let r=0;r<8;r++)for(let c=0;c<8;c++){
        const p=G.board[r][c]?.piece;
        if(p?.type==='K'){if(p.team==='p1')p1king=true;else p2king=true;}
      }
      if(!p1king){if(firstIsWhite)secondBotWins++;else firstBotWins++;break;}
      if(!p2king){if(firstIsWhite)firstBotWins++;else secondBotWins++;break;}

      const mv=iterativeDeepen(team,level,1000);

      if(!mv){draws++;break;}

      const res=mv.type==='pass'?applyPassToState(mv.fr,mv.fc,mv.tr,mv.tc):applyMoveToState(mv.fr,mv.fc,mv.tr,mv.tc);
      if(res==='king'||res==='goal'){
        if(team==='p1'){
          if(firstIsWhite)firstBotWins++;else secondBotWins++;
        } else {
          if(firstIsWhite)secondBotWins++;else firstBotWins++;
        }
        break;
      }
      if(res===false){draws++;break;}

      turn=team==='p1'?'p2':'p1';
      G.turn=turn;
      moves++;
    }
    if(moves>=200)draws++;
  }

  const total=firstBotWins+secondBotWins+draws;
  const wr=(firstBotWins+draws*0.5)/total;
  // Elo difference (positive = first bot stronger)
  let eloDiff=0;
  if(wr>0&&wr<1)eloDiff=-400*Math.log10(1/wr-1);

  self.postMessage({
    type:'selfplay_result',
    white:data.white,black:data.black,
    firstBotWins,secondBotWins,draws,total:totalGames,
    firstBotWinRate:(wr*100).toFixed(1)+'%',
    estimatedEloDifference:Math.round(eloDiff),
    performanceRating:{
      white:Math.round(1500+eloDiff/2),
      black:Math.round(1500-eloDiff/2)
    }
  });
}
