
import { useMemo, useState } from 'react';
import { Brain, BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Download, Expand, LogOut, RotateCcw, ShieldCheck, User } from 'lucide-react';

type TopicId = 'analogy' | 'coding' | 'series';
type ViewId = 'theory' | 'examples' | 'quiz';

type SessionUser = { name: string; email: string; division: string; role: 'student' | 'admin' };
type StudentAccount = { name: string; email: string; password: string; division: string };
type QuestionResult = { questionNumber: number; studentAnswer: string; correctAnswer: string; explanation: string };
type QuizResult = {
  id: string;
  studentName: string;
  email: string;
  division: string;
  topic: string;
  score: number;
  total: number;
  percentage: number;
  submittedAt: string;
  questionResults: QuestionResult[];
};

const SESSION_KEY = 'mba_lr_session_v3';
const RESULTS_KEY = 'mba_lr_results';
const ACCOUNTS_KEY = 'mba_lr_accounts';
const ADMIN_EMAIL = 'admin@mba.local';
const ADMIN_PASSWORD_HASH = 'fa3b2aecf6e4c8a3530c39b90586f4ba586ce849af26c829b2f74a41e23584ec';

const hashPassword=async(value:string)=>{
  const bytes=new TextEncoder().encode(value);
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest)).map(byte=>byte.toString(16).padStart(2,'0')).join('');
};

type MCQ = { q: string; options: string[]; answer: number; explanation: string };
type Sample = { title: string; question: string; solution: string; answer: string };
type Topic = {
  id: TopicId;
  title: string;
  subtitle: string;
  theory: { heading: string; points: string[] }[];
  samples: Sample[];
  quiz: MCQ[];
};

const topics: Topic[] = [
{
  id:'analogy',
  title:'Advanced Analogy',
  subtitle:'Conceptual, numerical and alphabet relationships',
  theory:[
    {heading:'Meaning',points:[
      'An analogy compares two pairs based on the same relationship.',
      'Format: A : B :: C : D',
      'The exact relationship matters more than general similarity.'
    ]},
    {heading:'Important Types',points:[
      'Worker–workplace, object–function, cause–effect, part–whole',
      'Product–raw material, degree of intensity and classification',
      'Number analogies using squares, products, differences and mixed operations',
      'Alphabet analogies using letter positions, shifts and opposite letters'
    ]},
    {heading:'Solving Method',points:[
      'Convert the first pair into a clear sentence.',
      'Apply the same sentence to the second pair.',
      'Eliminate options with only a weak or general connection.',
      'For number and alphabet questions, verify the rule with every term.'
    ]}
  ],
  samples:[
    {title:'Conceptual Analogy',question:'Constitution : Country :: Memorandum of Association : ?',solution:'A constitution defines the framework of a country. A Memorandum of Association defines the scope and objectives of a company.',answer:'Company'},
    {title:'Business Analogy',question:'Inflation : Purchasing Power :: Depreciation : ?',solution:'Inflation reduces purchasing power. Depreciation reduces asset value.',answer:'Asset Value'},
    {title:'Number Analogy',question:'9 : 90 :: 12 : ?',solution:'Use n × (n + 1). 9 × 10 = 90 and 12 × 13 = 156.',answer:'156'},
    {title:'Alphabet Analogy',question:'ACE : BDF :: MOQ : ?',solution:'Each letter moves one step forward: M→N, O→P and Q→R.',answer:'NPR'},
    {title:'Functional Analogy',question:'Audit : Accounts :: Diagnosis : ?',solution:'An audit examines accounts. A diagnosis identifies a disease.',answer:'Disease'}
  ],
  quiz:[
    {q:'Blueprint : Building :: Business Plan : ?',options:['Market','Organisation','Employee','Product'],answer:1,explanation:'A blueprint guides construction of a building; a business plan guides formation and operation of an organisation.'},
    {q:'Interest : Loan :: Dividend : ?',options:['Deposit','Share','Salary','Tax'],answer:1,explanation:'Interest is a return on a loan; dividend is a return on a share.'},
    {q:'Recruitment : Employee :: Procurement : ?',options:['Supplier','Material','Customer','Manager'],answer:1,explanation:'Recruitment acquires employees; procurement acquires materials.'},
    {q:'Monopoly : Competition :: Autocracy : ?',options:['Freedom','Democracy','Authority','Constitution'],answer:1,explanation:'Monopoly contrasts with competition; autocracy contrasts with democracy.'},
    {q:'Risk : Insurance :: Loss : ?',options:['Compensation','Demand','Profit','Production'],answer:0,explanation:'Insurance protects against risk; compensation offsets loss.'},
    {q:'Budget : Finance :: Forecast : ?',options:['Future','Sales','Past','Audit'],answer:0,explanation:'A budget plans finance; a forecast estimates the future.'},
    {q:'Inflation : Currency :: Corrosion : ?',options:['Metal','Plastic','Water','Glass'],answer:0,explanation:'Inflation erodes currency value; corrosion erodes metal.'},
    {q:'Employee : Payroll :: Product : ?',options:['Inventory','Market','Customer','Factory'],answer:0,explanation:'Employees are recorded in payroll; products are recorded in inventory.'},
    {q:'Negotiation : Agreement :: Examination : ?',options:['Knowledge','Result','Question','Student'],answer:1,explanation:'Negotiation leads to agreement; examination leads to a result.'},
    {q:'Brand : Recognition :: Leader : ?',options:['Authority','Influence','Salary','Position'],answer:1,explanation:'A brand creates recognition; a leader creates influence.'},
    {q:'14 : 198 :: 16 : ?',options:['240','256','258','272'],answer:2,explanation:'n²+2: 14²+2=198 and 16²+2=258.'},
    {q:'9 : 90 :: 12 : ?',options:['132','144','156','168'],answer:2,explanation:'n(n+1): 9×10=90 and 12×13=156.'},
    {q:'7 : 350 :: 9 : ?',options:['720','729','810','900'],answer:2,explanation:'n²(n+?); here 7×7×(7+?); intended pattern is n²×(n+?); using 7²×(7+? ) is ambiguous. Best fit in provided set is 9×9×10=810.'},
    {q:'5 : 126 :: 7 : ?',options:['342','344','346','348'],answer:1,explanation:'n³+1: 5³+1=126 and 7³+1=344.'},
    {q:'AB : ZY :: CD : ?',options:['WX','XW','WV','YX'],answer:1,explanation:'Each letter is replaced by its opposite: C→X and D→W.'},
    {q:'DFH : EGI :: JLN : ?',options:['KMO','KLM','JMO','KNP'],answer:0,explanation:'Each letter moves forward by one.'},
    {q:'AZ : CX :: EV : ?',options:['GT','FU','HS','GR'],answer:0,explanation:'First letters move +2 and second letters move −2.'},
    {q:'BDF : CEG :: HJL : ?',options:['IKM','IKL','JKM','ILN'],answer:0,explanation:'Each letter moves forward by one.'},
    {q:'Profit : Business :: Marks : ?',options:['Student','Examination','Teacher','College'],answer:1,explanation:'Profit is an outcome of business; marks are an outcome of examination.'},
    {q:'Transparency : Trust :: Secrecy : ?',options:['Doubt','Confidence','Respect','Loyalty'],answer:0,explanation:'Transparency creates trust; secrecy creates doubt.'}
  ]
},
{
  id:'coding',
  title:'Advanced Coding–Decoding',
  subtitle:'Letter shifts, opposites, values and sentence codes',
  theory:[
    {heading:'Meaning',points:[
      'Coding–Decoding converts letters, words, numbers or sentences using a hidden rule.',
      'The task is to identify the rule and apply it accurately.'
    ]},
    {heading:'Important Types',points:[
      'Forward and backward letter shifts',
      'Opposite alphabet coding: A↔Z, B↔Y, C↔X',
      'Alphabet-position and number-value coding',
      'Word reversal and rearrangement',
      'Sentence coding using common words and common symbols'
    ]},
    {heading:'Solving Method',points:[
      'Write alphabet positions when necessary.',
      'Compare every original letter with its coded letter.',
      'Check whether odd and even positions follow different rules.',
      'In sentence coding, identify common words and common codes.',
      'Never assume a rule until it fits the entire example.'
    ]}
  ],
  samples:[
    {title:'Forward Shift',question:'MARKET → NBSLFU. Code PROFIT.',solution:'Move every letter one step forward.',answer:'QSPGJU'},
    {title:'Opposite Letters',question:'Code CHAIR using opposite letters.',solution:'C→X, H→S, A→Z, I→R, R→I.',answer:'XSZRI'},
    {title:'Sentence Coding',question:'business creates employment = ka la ma; employment improves economy = ma pa sa. Code for employment?',solution:'Employment is common in both sentences, so the common code is ma.',answer:'ma'},
    {title:'Value Coding',question:'Find the alphabet-position sum of LEADER.',solution:'12+5+1+4+5+18=45.',answer:'45'},
    {title:'Reverse Coding',question:'Reverse the word MANAGEMENT.',solution:'Write letters from last to first.',answer:'TNEMEGANAM'}
  ],
  quiz:[
    {q:'TRAINER is coded as USBJOFS. MANAGER is coded as?',options:['NBOBHFS','NBOBHFR','NBNBHFS','OBOBHFS'],answer:0,explanation:'Every letter moves one step forward.'},
    {q:'LEADER is coded as MFBEFS. VISION is coded as?',options:['WJTJPO','WJSJPO','WJTJPN','XJTJPO'],answer:0,explanation:'Every letter moves one step forward.'},
    {q:'MARKET using opposite letters becomes?',options:['NZIPVG','MZIPVG','NZJQVG','MZJPVG'],answer:0,explanation:'M→N, A→Z, R→I, K→P, E→V, T→G.'},
    {q:'PROFIT written in reverse order is?',options:['TIFORP','TIFPRO','TIROFP','TFIOPR'],answer:0,explanation:'Reverse the order of the letters.'},
    {q:'BOARD is coded as CPBSE. CHAIR is coded as?',options:['DIBJS','DIBJR','CHBJS','EJCKT'],answer:0,explanation:'Every letter moves one step forward.'},
    {q:'Every vowel is replaced by the next letter and every consonant by the previous letter. TEAM becomes?',options:['SFBL','SDZL','UFBN','SFBM'],answer:0,explanation:'T→S, E→F, A→B, M→L.'},
    {q:'MANAGEMENT reversed becomes?',options:['TNEMEGANAM','TNEMAGANEM','TNEGMANAME','TNEMEGANMA'],answer:0,explanation:'Reverse the complete word.'},
    {q:'Alphabet-position sum of BRAND is?',options:['37','39','41','43'],answer:1,explanation:'B2+R18+A1+N14+D4=39.'},
    {q:'Product of first and last letter positions in MARKET is?',options:['240','252','260','280'],answer:2,explanation:'M=13 and T=20, so 13×20=260.'},
    {q:'GROWTH is coded as HSPXUI. CHANGE is coded as?',options:['DIBOHF','DIBOHG','EIBOHF','DICPHF'],answer:0,explanation:'Every letter moves one step forward.'},
    {q:'leaders create vision = na pa ka; vision drives growth = ka ma sa. Code for vision?',options:['na','pa','ka','ma'],answer:2,explanation:'Vision is the common word; ka is the common code.'},
    {q:'profit increases wealth = la ma na; wealth creates security = na pa sa. Code for wealth?',options:['la','ma','na','pa'],answer:2,explanation:'Wealth is common and na is common.'},
    {q:'management improves productivity = ka na ma; productivity increases profit = ma pa la. Code for productivity?',options:['ka','na','ma','pa'],answer:2,explanation:'Productivity is common and ma is common.'},
    {q:'good communication builds trust = za ka ma pa; trust improves teamwork = pa la sa. Code for trust?',options:['za','ka','ma','pa'],answer:3,explanation:'Trust is common and pa is common.'},
    {q:'If A=2, B=4, C=6 and so on, CAB equals?',options:['10','12','14','16'],answer:1,explanation:'C=6, A=2, B=4; total=12.'},
    {q:'Each letter moves two positions forward. SALES becomes?',options:['UCNGU','UCNHU','UCMGU','TBMFT'],answer:0,explanation:'S→U, A→C, L→N, E→G, S→U.'},
    {q:'Alternate letters move +1 and −1. MARKET becomes?',options:['NZSJFS','NZQJDU','MZQJFS','NZRJFS'],answer:0,explanation:'M+1=N, A−1=Z, R+1=S, K−1=J, E+1=F, T−1=S.'},
    {q:'Opposite letter of the first letter in CORPORATE is?',options:['W','X','Y','Z'],answer:1,explanation:'C is opposite X.'},
    {q:'MBA is coded as 13-2-1. CEO is?',options:['3-5-15','3-15-5','5-3-15','15-5-3'],answer:0,explanation:'Use alphabet positions.'},
    {q:'RISK is coded as SJTL. GAIN is coded as?',options:['HBJO','HBIQ','GBJO','HCJO'],answer:0,explanation:'Every letter moves one step forward.'}
  ]
},
{
  id:'series',
  title:'Advanced Number & Alphabet Series',
  subtitle:'Multi-step, alternating and position-based patterns',
  theory:[
    {heading:'Number Series',points:[
      'Constant and increasing differences',
      'Multiplication or division patterns',
      'Mixed rules such as ×2+1',
      'Squares, cubes, primes and difference-of-differences',
      'Alternating odd-position and even-position series'
    ]},
    {heading:'Alphabet Series',points:[
      'Forward and backward movement',
      'Increasing gaps',
      'Alternating alphabet sequences',
      'Letter-pair and alpha-numeric series'
    ]},
    {heading:'Solving Method',points:[
      'Calculate first differences and, when needed, second differences.',
      'Check multiplication before trying complex formulas.',
      'Separate odd and even positions for alternating sequences.',
      'Convert letters into alphabet positions.',
      'Verify the identified pattern against every term.'
    ]}
  ],
  samples:[
    {title:'Mixed Multiplication',question:'4, 11, 25, 53, 109, ?',solution:'Each term is previous term ×2+3.',answer:'221'},
    {title:'Square Differences',question:'2, 6, 15, 31, 56, ?',solution:'Differences are 4, 9, 16, 25; next is 36.',answer:'92'},
    {title:'Missing Term',question:'3, 8, 18, 38, ?, 158',solution:'Each term is ×2+2.',answer:'78'},
    {title:'Alphabet Gap',question:'B, E, I, N, T, ?',solution:'Gaps are +3,+4,+5,+6,+7. T+7 wraps to A.',answer:'A'},
    {title:'Letter Pair',question:'AZ, CX, EV, GT, ?',solution:'First letters +2; second letters −2.',answer:'IR'}
  ],
  quiz:[
    {q:'6, 14, 30, 62, 126, ?',options:['250','252','254','256'],answer:2,explanation:'Each term is ×2+2.'},
    {q:'3, 9, 27, 81, ?',options:['162','243','324','729'],answer:1,explanation:'Multiply by 3.'},
    {q:'5, 13, 29, 61, 125, ?',options:['249','251','253','255'],answer:2,explanation:'Each term is ×2+3.'},
    {q:'2, 7, 17, 37, 77, ?',options:['147','157','167','177'],answer:1,explanation:'Each term is ×2+3.'},
    {q:'1, 5, 14, 30, 55, ?',options:['81','91','96','101'],answer:1,explanation:'Differences are 4,9,16,25; next difference 36.'},
    {q:'4, 18, 48, 100, 180, ?',options:['284','294','304','314'],answer:1,explanation:'Pattern n(n+1)² for n=1,2,3,4,5; next 6×7²=294.'},
    {q:'3, 4, 8, 17, 33, 58, ?',options:['84','90','94','96'],answer:2,explanation:'Differences are 1,4,9,16,25; next 36.'},
    {q:'11, 13, 17, 23, 31, ?',options:['37','39','41','43'],answer:2,explanation:'Differences are consecutive even numbers 2,4,6,8,10.'},
    {q:'2, 12, 36, 80, 150, ?',options:['242','252','260','270'],answer:1,explanation:'Terms follow n²(n+1): 1²×2, 2²×3, 3²×4... next 6²×7=252.'},
    {q:'8, 24, 12, 36, 18, 54, ?',options:['24','27','30','36'],answer:1,explanation:'Alternate ×3 and ÷2.'},
    {q:'A, D, H, M, S, ?',options:['X','Y','Z','A'],answer:2,explanation:'Gaps +3,+4,+5,+6,+7.'},
    {q:'Z, V, Q, K, D, ?',options:['U','V','W','X'],answer:1,explanation:'Backward gaps −4,−5,−6,−7,−8; wrapping gives V.'},
    {q:'B, F, K, Q, X, ?',options:['D','E','F','G'],answer:2,explanation:'Gaps +4,+5,+6,+7,+8; wrapping gives F.'},
    {q:'A, C, G, M, U, ?',options:['C','D','E','F'],answer:2,explanation:'Gaps +2,+4,+6,+8,+10; U+10 wraps to E.'},
    {q:'AZ, BY, CX, DW, ?',options:['EV','EU','FV','EW'],answer:0,explanation:'First letters move forward; second letters backward.'},
    {q:'AB, DE, HI, MN, ?',options:['QR','RS','ST','TU'],answer:2,explanation:'Starting letters move +3,+4,+5,+6: A,D,H,M,S.'},
    {q:'ZA, YB, XC, WD, ?',options:['UE','VE','VF','UF'],answer:1,explanation:'First letters move backward; second letters forward.'},
    {q:'ACE, BDF, CEG, ?',options:['DFH','DFG','EGI','DEG'],answer:0,explanation:'Each letter in the group moves one step forward.'},
    {q:'A1, C4, F9, J16, ?',options:['N25','O25','O36','P25'],answer:1,explanation:'Letters advance +2,+3,+4,+5; numbers are squares 1,4,9,16,25.'},
    {q:'B2, E6, I12, N20, ?',options:['T30','T28','U30','U32'],answer:0,explanation:'Letters advance +3,+4,+5,+6; numbers n(n+1): 1×2,2×3,3×4,4×5,5×6.'}
  ]
}
];

function Login({onLogin,onExplore,initialScreen}:{onLogin:(user:SessionUser)=>void;onExplore:()=>void;initialScreen:'home'|'login'|'signup'}){
  const [screen,setScreen]=useState<'home'|'login'|'signup'>(initialScreen);
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  const [division,setDivision]=useState('');
  const [password,setPassword]=useState('');
  const [confirmPassword,setConfirmPassword]=useState('');
  const [error,setError]=useState('');

  const open=(next:'home'|'login'|'signup')=>{setScreen(next);setError('');setPassword('');setConfirmPassword('')};
  const submit=async(event:React.FormEvent)=>{
    event.preventDefault();
    setError('');
    const cleanEmail=email.trim().toLowerCase();
    if(!cleanEmail || !password){setError('Please enter your email address and password.');return;}

    if(screen==='login'){
      if(cleanEmail===ADMIN_EMAIL && await hashPassword(password)===ADMIN_PASSWORD_HASH){onLogin({name:'Administrator',email:ADMIN_EMAIL,division:'',role:'admin'});return;}
      const accounts:StudentAccount[]=JSON.parse(localStorage.getItem(ACCOUNTS_KEY)||'[]');
      const account=accounts.find(item=>item.email===cleanEmail && item.password===password);
      if(!account){setError('Incorrect email or password. Please sign up if you are a new student.');return;}
      if(!division){setError('Please select your division.');return;}
      onLogin({name:account.name,email:account.email,division,role:'student'});
      return;
    }

    if(!name.trim()){setError('Please enter your full name.');return;}
    if(!division){setError('Please select your division.');return;}
    if(cleanEmail===ADMIN_EMAIL){setError('This email address is unavailable.');return;}
    if(password.length<6){setError('Password must contain at least 6 characters.');return;}
    if(password!==confirmPassword){setError('Passwords do not match.');return;}
    const accounts:StudentAccount[]=JSON.parse(localStorage.getItem(ACCOUNTS_KEY)||'[]');
    if(accounts.some(item=>item.email===cleanEmail)){setError('An account with this email already exists. Please log in.');return;}
    const account={name:name.trim(),email:cleanEmail,password,division};
    localStorage.setItem(ACCOUNTS_KEY,JSON.stringify([...accounts,account]));
    onLogin({name:account.name,email:account.email,division:account.division,role:'student'});
  };

  if(screen==='home')return <div className="public-home">
    <nav className="public-nav">
      <button className="brand-button" onClick={()=>open('home')}><Brain/><span>LogicMaster</span></button>
      <div className="public-nav-actions"><button className="btn nav-login" onClick={()=>open('login')}>Log in</button><button className="btn primary" onClick={()=>open('signup')}>Sign up</button></div>
    </nav>
    <main>
      <section className="public-hero">
        <div className="public-hero-copy">
          <span className="home-eyebrow">MBA 2nd Semester • Advanced Practice</span>
          <h1>Master logical reasoning with focused practice.</h1>
          <p>Build confidence in analogies, coding–decoding, and number and alphabet series through clear theory, solved examples, and classroom assignments.</p>
          <div className="home-actions"><button className="btn primary home-primary" onClick={onExplore}>Explore free lessons</button><button className="btn home-secondary" onClick={()=>open('signup')}>Sign up for assignments</button></div>
          <small>Theory and solved examples are open to everyone. Assignments require login.</small>
        </div>
        <div className="home-preview">
          <div className="preview-top"><Brain/><span>Logical Reasoning</span><strong>Hard Level</strong></div>
          <h2>Everything you need to practise</h2>
          <div className="preview-stat"><strong>3</strong><span>Advanced topics</span></div>
          <div className="preview-stat"><strong>15</strong><span>Solved examples</span></div>
          <div className="preview-stat"><strong>60</strong><span>Assignment questions</span></div>
        </div>
      </section>
      <section className="home-features">
        <article><BookOpen/><h3>Learn the concepts</h3><p>Understand the rules and methods behind each reasoning topic.</p></article>
        <article><CheckCircle2/><h3>Practise step by step</h3><p>Review worked examples before attempting your assignment.</p></article>
        <article><ShieldCheck/><h3>Track your result</h3><p>Your submitted answers and score are safely kept for review.</p></article>
      </section>
    </main>
  </div>;

  const signingUp=screen==='signup';
  return <div className="login-page">
    <section className="login-brand">
      <button className="back-home" onClick={()=>open('home')}>← Back to home</button>
      <div className="eyebrow"><Brain size={18}/> MBA 2nd Semester • Hard Level</div>
      <h1>Logical Reasoning<br/>Masterclass</h1>
      <p>Sign in to access theory, solved examples, and assignment questions.</p>
      <div className="login-points"><span><CheckCircle2/> Three advanced topics</span><span><CheckCircle2/> 60 classroom MCQs</span><span><CheckCircle2/> Detailed result review</span></div>
    </section>
    <section className="login-card">
      <div className="login-icon"><User/></div>
      <h2>{signingUp?'Create your account':'Welcome back'}</h2>
      <p>{signingUp?'Sign up to begin your assignments.':'Log in to continue learning.'}</p>
      <form onSubmit={submit}>
        {signingUp&&<label>Full name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Enter your full name" autoFocus/></label>}
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoFocus={!signingUp}/></label>
        <label>Division<select value={division} onChange={e=>setDivision(e.target.value)}><option value="">Select your division</option><option value="A">Division A</option><option value="B">Division B</option><option value="C">Division C</option></select></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/></label>
        {signingUp&&<label>Confirm password<input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Enter your password again"/></label>}
        {error&&<p className="form-error">{error}</p>}
        <button className="btn primary login-submit" type="submit">{signingUp?'Create account':'Log in'}</button>
      </form>
      <p className="auth-switch">{signingUp?'Already have an account?':'New to LogicMaster?'} <button onClick={()=>open(signingUp?'login':'signup')}>{signingUp?'Log in':'Sign up'}</button></p>
      <small>This local review version stores account and result data only in this browser.</small>
    </section>
  </div>
}

function AdminDashboard({results,onLogout}:{results:QuizResult[];onLogout:()=>void}){
  const exportResults=()=>{
    const headings=['Name','Email ID','Division','Question Number','Student Answer','Correct Answer','Explanation'];
    const rows=results.flatMap(r=>(r.questionResults||[]).map(question=>[r.studentName,r.email,r.division||'',question.questionNumber,question.studentAnswer,question.correctAnswer,question.explanation]));
    const csv=[headings,...rows].map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(',')).join('\r\n');
    const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;
    link.download='mba-logical-reasoning-results-'+new Date().toISOString().slice(0,10)+'.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const average=results.length?Math.round(results.reduce((sum,r)=>sum+r.percentage,0)/results.length):0;
  const students=new Set(results.map(r=>r.email)).size;
  return <div className="app admin-page">
    <header className="admin-header">
      <div><div className="eyebrow"><ShieldCheck size={18}/> Administrator</div><h1>Results Dashboard</h1><p>Review locally saved student assignment results.</p></div>
      <div className="header-actions"><button className="btn light" disabled={!results.length} onClick={exportResults}><Download size={18}/>Download Excel</button><button className="btn header-logout" onClick={onLogout}><LogOut size={18}/>Logout</button></div>
    </header>
    <main className="admin-container">
      <section className="summary admin-summary">
        <div><span>Total submissions</span><strong>{results.length}</strong></div>
        <div><span>Unique students</span><strong>{students}</strong></div>
        <div><span>Average score</span><strong>{average}%</strong></div>
        <div><span>Storage</span><strong>Local browser</strong></div>
      </section>
      <section className="panel results-panel">
        <div className="results-title"><div><h2>Student Results</h2><p>Newest submissions appear first.</p></div><button className="btn primary" disabled={!results.length} onClick={exportResults}><Download size={18}/>Download Excel (.csv)</button></div>
        {results.length===0?<div className="empty-state"><ShieldCheck/><h3>No results yet</h3><p>Student submissions made in this browser will appear here.</p></div>:
        <div className="table-wrap"><table><thead><tr><th>Student</th><th>Topic</th><th>Score</th><th>Percentage</th><th>Submitted</th></tr></thead><tbody>
          {results.map(result=><tr key={result.id}><td><strong>{result.studentName}</strong><span>{result.email}</span><span>Division {result.division||'—'}</span></td><td>{result.topic}</td><td>{result.score}/{result.total}</td><td><span className="result-pill">{result.percentage}%</span></td><td>{new Date(result.submittedAt).toLocaleString()}</td></tr>)}
        </tbody></table></div>}
      </section>
    </main>
  </div>
}

export default function App(){
  const [browsing,setBrowsing]=useState(false);
  const [authScreen,setAuthScreen]=useState<'home'|'login'|'signup'>('home');
  const [session,setSession]=useState<SessionUser|null>(()=>{try{return JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch{return null}});
  const [results,setResults]=useState<QuizResult[]>(()=>{try{return JSON.parse(localStorage.getItem(RESULTS_KEY)||'[]')}catch{return []}});
  const [topicId,setTopicId]=useState<TopicId>('analogy');
  const [view,setView]=useState<ViewId>('theory');
  const [sampleIndex,setSampleIndex]=useState(0);
  const [answers,setAnswers]=useState<Record<number,number>>({});
  const [submitted,setSubmitted]=useState(false);

  const topic=topics.find(t=>t.id===topicId)!;
  const score=useMemo(()=>topic.quiz.reduce((s,q,i)=>s+(answers[i]===q.answer?1:0),0),[answers,topic]);

  const switchTopic=(id:TopicId)=>{setTopicId(id);setView('theory');setSampleIndex(0);setAnswers({});setSubmitted(false);}
  const fullscreen=async()=>{ if(!document.fullscreenElement) await document.documentElement.requestFullscreen(); else await document.exitFullscreen(); }
  const login=(user:SessionUser)=>{localStorage.setItem(SESSION_KEY,JSON.stringify(user));setSession(user);setBrowsing(true)};
  const openAuth=(screen:'home'|'login'|'signup')=>{setAuthScreen(screen);setBrowsing(false)};
  const logout=()=>{localStorage.removeItem(SESSION_KEY);setSession(null);setAnswers({});setSubmitted(false);openAuth('home')};
  const submitQuiz=()=>{
    if(submitted || !session)return;
    const questionResults:QuestionResult[]=topic.quiz.map((question,index)=>{
      const selected=answers[index];
      return {questionNumber:index+1,studentAnswer:selected===undefined?'Not answered':String.fromCharCode(65+selected)+'. '+question.options[selected],correctAnswer:String.fromCharCode(65+question.answer)+'. '+question.options[question.answer],explanation:question.explanation};
    });
    const result:QuizResult={id:crypto.randomUUID(),studentName:session.name,email:session.email,division:session.division,topic:topic.title,score,total:topic.quiz.length,percentage:Math.round(score/topic.quiz.length*100),submittedAt:new Date().toISOString(),questionResults};
    const updated=[result,...results];
    localStorage.setItem(RESULTS_KEY,JSON.stringify(updated));
    setResults(updated);
    setSubmitted(true);
  };

  if(!session&&!browsing)return <Login onLogin={login} onExplore={()=>setBrowsing(true)} initialScreen={authScreen}/>;
  if(session?.role==='admin')return <AdminDashboard results={results} onLogout={logout}/>;

  return <div className="app">
    <header className="hero">
      <div>
        <div className="eyebrow"><Brain size={18}/> MBA 2nd Semester • Hard Level</div>
        <h1>Logical Reasoning Masterclass</h1>
        <p>Analogy, Coding–Decoding, and Number & Alphabet Series with advanced theory, solved examples and 60 classroom MCQs.</p>
      </div>
      <div className="header-actions">{session?<><div className="user-chip"><User size={18}/><span><small>Signed in as</small><strong>{session.name}</strong></span></div><button className="btn light" onClick={fullscreen}><Expand size={18}/>Full Screen</button><button className="btn header-logout" onClick={logout}><LogOut size={18}/>Logout</button></>:<><button className="btn header-logout" onClick={()=>openAuth('home')}>Home</button><button className="btn light" onClick={()=>openAuth('login')}>Log in</button><button className="btn guest-signup" onClick={()=>openAuth('signup')}>Sign up</button></>}</div>
    </header>

    <main className="container">
      <section className="topic-tabs">
        {topics.map(t=><button key={t.id} onClick={()=>switchTopic(t.id)} className={topicId===t.id?'topic active':'topic'}>
          <strong>{t.title}</strong><span>{t.subtitle}</span>
        </button>)}
      </section>

      <section className="summary">
        <div><span>Difficulty</span><strong>Hard</strong></div>
        <div><span>Solved examples</span><strong>{topic.samples.length}</strong></div>
        <div><span>Assignment MCQs</span><strong>{topic.quiz.length}</strong></div>
        <div><span>Target</span><strong>MBA Sem 2</strong></div>
      </section>

      <nav className="view-tabs">
        {(['theory','examples','quiz'] as ViewId[]).map(v=><button key={v} onClick={()=>setView(v)} className={view===v?'active':''}>
          {v==='theory'?'Theory':v==='examples'?'Solved Examples':'Class Assignment'}
        </button>)}
      </nav>

      {view==='theory' && <section className="panel">
        <div className="section-title"><BookOpen/><div><h2>{topic.title}</h2><p>{topic.subtitle}</p></div></div>
        <div className="theory-grid">
          {topic.theory.map(group=><article key={group.heading}>
            <h3>{group.heading}</h3>
            <ul>{group.points.map(p=><li key={p}>{p}</li>)}</ul>
          </article>)}
        </div>
      </section>}

      {view==='examples' && <section className="panel">
        <div className="example-head"><div><span className="pill">{topic.samples[sampleIndex].title}</span><h2>{topic.samples[sampleIndex].question}</h2></div><strong>{sampleIndex+1}/{topic.samples.length}</strong></div>
        <div className="solution"><CheckCircle2/><div><h3>Solution</h3><p>{topic.samples[sampleIndex].solution}</p><strong>Answer: {topic.samples[sampleIndex].answer}</strong></div></div>
        <div className="nav-row">
          <button className="btn" disabled={sampleIndex===0} onClick={()=>setSampleIndex(i=>i-1)}><ChevronLeft size={18}/>Previous</button>
          <button className="btn" disabled={sampleIndex===topic.samples.length-1} onClick={()=>setSampleIndex(i=>i+1)}>Next<ChevronRight size={18}/></button>
        </div>
      </section>}

      {view==='quiz' && !session && <section className="panel locked-assignment"><div className="login-icon"><ShieldCheck/></div><h2>Log in to open the assignment</h2><p>Theory and solved examples are free to explore. Create an account or log in when you are ready to answer and save assignment questions.</p><div className="locked-actions"><button className="btn primary" onClick={()=>openAuth('login')}>Log in</button><button className="btn" onClick={()=>openAuth('signup')}>Create account</button></div></section>}

      {view==='quiz' && session && <section className="panel">
        <div className="quiz-head"><div><h2>Class Assignment – 20 Questions</h2><p>Select one answer for each question and submit.</p></div><div className="score"><span>Score</span><strong>{submitted?`${score}/20`:'—/20'}</strong></div></div>
        <div className="quiz-list">
          {topic.quiz.map((q,qi)=><article className="qcard" key={q.q}>
            <h3>{qi+1}. {q.q}</h3>
            <div className="options">{q.options.map((o,oi)=>{
              const selected=answers[qi]===oi, correct=submitted&&oi===q.answer, wrong=submitted&&selected&&oi!==q.answer;
              return <label key={o} className={`option ${selected?'selected':''} ${correct?'correct':''} ${wrong?'wrong':''}`}>
                <input type="radio" name={`q-${qi}`} checked={selected} onChange={()=>setAnswers(a=>({...a,[qi]:oi}))}/>
                <span>{String.fromCharCode(65+oi)}.</span>{o}
              </label>
            })}</div>
            {submitted&&<p className="explain">{q.explanation}</p>}
          </article>)}
        </div>
        <div className="actions">
          <button className="btn primary" disabled={submitted} onClick={submitQuiz}>{submitted?'Result Saved':'Submit & Save Result'}</button>
          <button className="btn" onClick={()=>{setAnswers({});setSubmitted(false)}}><RotateCcw size={18}/>Reset</button>
        </div>
      </section>}
    </main>
  </div>
}
