/* What to learn in each topic, each with one exact video.
   [objective, [numbers of the topic's questions it covers, from 0], video title, YouTube id, seconds]
   Order matters: the first ones are taught first. Leave the last three out if there is no video. */
(() => {
const O = {
'dig-1': [
 ['Write a negative number in two’s complement, and give the range of an n-bit signed number', [0, 1], 'Data Representation using 2’s Complement', 'kxcL0Vb5bEQ', 466],
 ['Convert between hexadecimal and binary without a calculator', [3], 'Hexadecimal to Binary & Binary to Hexadecimal Conversion', 'WI6Uvci2p7E', 409],
 ['Subtract by adding a two’s complement, and spot when the answer overflows', [2], 'Binary Subtraction using 2’s Complement', 'L_m7jBvtzpQ', 793],
 ['Turn a decimal number into hexadecimal', [3], 'Decimal to Hexadecimal Conversion', 'uVpQ9pPskNI', 371]],
'dig-2': [
 ['Use the main laws, including A + A′B = A + B and De Morgan', [0, 1], 'Introduction to Boolean Algebra (Part 2)', 'OjWmVCG8PLA', 601],
 ['Simplify an expression step by step', [2], 'Boolean Algebra Examples (Part 1)', 'k04ksfLBuak', 468],
 ['Spot and drop a redundant term', [], 'Redundancy Theorem (Boolean Algebra Trick)', '3pbH9IhxwOg', 452],
 ['Build other gates from NAND, and use XOR as a controlled inverter', [3, 4]]],
'dig-3': [
 ['Draw a K-map in the right order and explain why neighbours differ by one bit', [1], 'Karnaugh Map (K’ Map) - Part 1', 'FPrcIhqNPVo', 1545],
 ['Group a 4-variable map, and say how many variables each group removes', [0], '4 Variable Karnaugh Map (Part 1)', 'k_gavfON5uA', 677],
 ['Read the simplest expression from a list of minterms', [2], 'Karnaugh Map (K’ Map) - Part 2', 'uWjKzsWXAF4', 861],
 ['Use don’t-cares only when they help', [3], 'Don’t Care in Karnaugh Map (K’ Map)', '_F9nAb6m4U4', 605]],
'dig-4': [
 ['Work out how many select lines a multiplexer needs, and draw an 8-to-1', [0], '8X1 Multiplexer', 'b0z7YKKCCyY', 351],
 ['Explain what a multiplexer does', [0], 'Introduction to Multiplexers | MUX Basic', 'FKvnmxte98A', 747],
 ['Derive the sum and carry of a full adder', [1], 'Full Adder', 'RK3P9L2ZXk4', 818],
 ['Say which decoder output goes high for a given input', [3], 'Introduction to Encoders and Decoders', 'feBvhLFQEDk', 412],
 ['Explain why carry lookahead beats ripple carry', [2], 'Carry Lookahead Adder (Part 1) | CLA Generator', '6Z1WikEWxH0', 385]],
'dig-5': [
 ['Tell a latch from a flip-flop, and draw how each responds', [0], 'Difference between Latch and Flip Flop', 'm1QBxTeVaNs', 333],
 ['Predict the output of a D flip-flop from a waveform', [1], 'Introduction to D flip flop', 'dnfXXpW7tIw', 275],
 ['Use a flip-flop that toggles to divide a clock by 2', [2], 'Introduction to T flip flop', 'wcfnEla_Y78', 201],
 ['Explain asynchronous preset and clear', [3], 'Preset and Clear Inputs in Flip Flop', 'mXoQ4WAQ0qk', 332]],
'dig-6': [
 ['Find how many flip-flops a mod-N counter needs', [0], 'Modulus of the Counter & Counting up to Particular Value', 'l20xHDJPHBM', 810],
 ['Explain how a counter divides a clock', [3], 'Introduction to Counters | Important', 'iaIu5SYmWVM', 700],
 ['Compare the delay of ripple and synchronous counters', [2], 'Types of Counters | Comparison between Ripple and Synchronous counters', 'yqg1sqhZG3M', 427],
 ['Count the states of a Johnson counter', [1], 'Johnson’s Counter (Twisted/Switch Tail Ring Counter)', 'X4mx7J1ckyU', 459]],
'dig-7': [
 ['Tell Moore from Mealy, and say what each output depends on', [0], 'Mealy and Moore State Machines (Part 1)', '0_OZKWdCixw', 579],
 ['List the states of a sequence detector', [1], 'Sequence or Pattern Detector', 'XNAK-L7NlOM', 542],
 ['Design a full detector, including overlapping matches', [3], 'Sequence Detector (Example)', 'HXG_YPVNIsM', 939],
 ['Reduce the states and choose an encoding', [2], 'State Reduction and Assignment', 'IXORIs1dHs0', 425]],
'dig-8': [
 ['Define setup time, hold time and clock-to-Q on a waveform', [1], 'Setup Time and Hold Time of Flip Flop Explained | Digital Electronics', '3t8ndX2hqHA', 1057],
 ['Calculate the highest clock frequency, and say how to raise it', [0, 3], 'SETUP ANALYSIS | MAXIMUM CLOCK FREQUENCY | STA - 4', 'db8AzrX0GrA', 622],
 ['Fix a hold violation, and explain why a slower clock does not help', [2], 'Hold Time | STA | Back To Basics', 'xY63pG1gYuM', 537]]
};
for (const [id, list] of Object.entries(O)) {
  const [s, n] = id.split('-');
  TAPEOUT.list.find(x => x.id === s).topics[n - 1].goals = list.map(g => ({ t: g[0], q: g[1], v: g[2], id: g[3], s: g[4] }));
}
// where to search inside a course for topics without exact videos yet
const F = { ver: 'NPTEL Hardware Modeling using Verilog Indranil Sengupta', ana: 'Razavi Electronics 1', cmo: 'NPTEL CMOS Digital VLSI Design Dasgupta', sta: 'NPTEL VLSI Design Flow RTL to GDS', phy: 'NPTEL VLSI Physical Design with Timing Analysis', avl: 'NPTEL Analog IC Design Krishnapura' };
for (const s of TAPEOUT.list) if (F[s.id]) s.find = F[s.id];
})();
