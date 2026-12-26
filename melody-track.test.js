const {test}=require('node:test'),assert=require('node:assert/strict'),{selectMelodyTrack}=require('./melody-select');
const note=(time,pitch,duration,amplitude=.8)=>({startTimeSeconds:time,pitchMidi:pitch,durationSeconds:duration,amplitude});
test('ignores bass onset while a higher melody note is sustained',()=>{let notes=[note(0,72,.49),note(.25,48,.2),note(.5,74,.3)],r=selectMelodyTrack(notes,[0,.25,.5]);assert.deepEqual(r.map(n=>n.time),[0,.5]);assert.deepEqual(r.map(n=>n.pitch),[72,74]);});
test('retains repeated notes with separate onsets',()=>{let notes=[note(0,72,.18),note(.25,72,.18),note(.5,74,.18)],r=selectMelodyTrack(notes,[0,.25,.5]);assert.deepEqual(r.map(n=>n.time),[0,.25,.5]);});
test('empty or invalid inputs produce no melody',()=>{assert.deepEqual(selectMelodyTrack([],[]),[]);});
