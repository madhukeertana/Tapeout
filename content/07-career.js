/* checked: the month these facts were looked up. Dates and rules change every year. */
TAPEOUT.roles=[
{id:'rtl',name:'RTL design',does:'Writes the digital logic of the chip.',w:{dig:3,ver:3,arc:3,sta:2,scr:1,fpg:1}},
{id:'vfy',name:'Verification',does:'Finds bugs before the chip is made.',w:{ver:3,vfy:3,dig:2,arc:1,scr:2,c:1}},
{id:'pd',name:'Physical design',does:'Turns logic into a layout that meets timing.',w:{sta:3,phy:3,cmo:3,scr:2,dig:1}},
{id:'ana',name:'Analog and mixed-signal',does:'Designs amplifiers, converters and power circuits.',w:{ana:3,avl:3,cmo:2}},
{id:'emb',name:'Embedded and firmware',does:'Writes software that runs close to the hardware.',w:{c:3,emb:3,arc:1,scr:1,dig:1}}];
TAPEOUT.checked='December 2026';
/* open: month applications usually open. year: your college year when it fits. */
TAPEOUT.internships=[
{id:'social',name:'Social Internship, plus time in a professor’s lab',when:'2027-05',apply:'2027-03',year:1,note:'Part of your KL curriculum in Summer 1. Ask a DDCA or VLSI professor in March whether you can help in the lab.',u:'https://y26btech.klef.in/'},
{id:'sure28',name:'IIT Hyderabad SURE',when:'2028-05',apply:'2028-02',year:2,note:'For 2nd and 3rd-year B.Tech students outside IIT Hyderabad in the top 20% of their discipline. Calls have come out every February since 2023.',u:'https://www.talentd.in/articles/iit-hyderabad-sure-internship'},
{id:'tech',name:'Technical Internship: VLSI or embedded company, or research lab',when:'2028-05',apply:'2027-12',year:2,note:'Part of your KL curriculum in Summer 2. Start asking the placement cell, seniors and professors in December.',u:'https://y26btech.klef.in/'},
{id:'c2s',name:'Chips to Startup (C2S) internship notices',when:'2028-07',apply:'2027-11',year:2,note:'Government page that posts chip-company openings. Some, such as Arm’s 2027 call, only take nominations from about 100 supported institutions, so ask if KL is one.',u:'https://c2s.gov.in/internship.jsp'},
{id:'qcom',name:'Qualcomm India summer internship',when:'2029-05',apply:'2028-08',year:3,note:'For enrolled ECE, EE and CS students. At least one semester must remain after it ends. Openings appear through the year, so check from August.',u:'https://electronics-geek.com/ece-internships-2026-27/'},
{id:'ti',name:'Texas Instruments, Intel, NVIDIA, AMD and others',when:'2029-05',apply:'2028-07',year:3,note:'Mostly campus drives for pre-final-year students. Ask which ones visit KL. The link lists programmes to filter.',u:'https://vlsibeginners.com/internships/'},
{id:'iitm',name:'IIT Madras Summer Fellowship',when:'2029-05',apply:'2029-02',year:3,note:'Reported as open to 3rd-year engineering students from outside the IITs. Applications have usually opened in February.',u:'https://www.masaischool.com/blog/iit-summer-internship-2027/'},
{id:'isro',name:'ISRO student internship',when:'2029-05',apply:'2029-02',year:3,note:'B.Tech students need to have completed the 6th semester. Centres post their own forms.',u:'https://electronics-geek.com/ece-internships-2026-27/'}];
const NP='₹1,000 for the optional exam. Learning is free.';
TAPEOUT.certs=[
{id:'np-dig',name:'NPTEL Digital Circuits, or Switching Circuits',slot:'Year 1 or 2',roles:['rtl','vfy'],cost:NP,worth:'Good now, and it also revises DDCA.',u:'https://nptel.ac.in/courses/108105113'},
{id:'np-ver',name:'NPTEL Hardware Modeling using Verilog',slot:'Year 2',roles:['rtl','vfy'],cost:NP,worth:'The best early choice. 8 weeks, and it ends with a processor.',u:'https://nptel.ac.in/courses/106105165/'},
{id:'np-cmos',name:'NPTEL CMOS Digital VLSI Design',slot:'T6',roles:['pd','ana'],cost:NP,worth:'Take it straight after your CMOS course.',u:'https://nptel.ac.in/courses/108107129'},
{id:'np-flow',name:'NPTEL VLSI Design Flow: RTL to GDS',slot:'T7',roles:['rtl','pd','vfy'],cost:NP,worth:'Covers the whole flow, with timing. Useful for every digital role.',u:'https://nptel.ac.in/courses/108106191'},
{id:'np-pd',name:'NPTEL VLSI Physical Design with Timing Analysis',slot:'T8',roles:['pd'],cost:NP,worth:'Only if you choose physical design.',u:'https://nptel.ac.in/courses/108107380'},
{id:'np-ana',name:'NPTEL Analog IC Design',slot:'T8 or T9',roles:['ana'],cost:NP,worth:'Only if you choose analog. It is hard, so give it time.',u:'https://nptel.ac.in/courses/117106030'},
{id:'kl',name:'KL value-added global certification (four slots)',slot:'T6 to T9',roles:['rtl','vfy','pd','ana','emb'],cost:'Ask your department.',worth:'Already in your curriculum. Pick ones that match your role.',u:'https://y26btech.klef.in/'}];
TAPEOUT.hr=[
['Tell me about yourself.','Keep it under 90 seconds: who you are, the project you are proudest of with one result, and why this role. Do not repeat your resume line by line.',['Under 90 seconds','One project with a result','Why this role']],
['Tell me about a bug that took you a long time.','Say what you saw, what you guessed, how you narrowed it down, what it was, and what you now do differently.',['What you saw','How you narrowed it','Root cause','What changed']],
['Tell me about something you did not finish.','Be honest. Say why, what it cost, and how you work differently now. Do not blame others.',['Honest','No blame','What changed']],
['You worked in a team that disagreed. What did you do?','Give the situation, the other view fairly, what you suggested to settle it, such as a quick test, and the result.',['Fair to the other side','A way to decide','Result']],
['Why semiconductors?','Link it to something you have built and enjoyed, and to what this company makes. Avoid general lines about the future.',['Personal reason','Something you built','Knows the company']],
['Do you have any questions for us?','Ask two real ones, such as what a new graduate does in the first three months, or how the team checks its designs.',['Two questions','About the work']]];
