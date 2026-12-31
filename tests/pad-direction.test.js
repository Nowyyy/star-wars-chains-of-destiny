'use strict';
const assert=require('node:assert/strict');const {direction}=require('../dist/pad-direction');
const r={left:0,top:0,right:150,bottom:150,width:150,height:150};
assert.equal(direction(75,10,r).u,true);assert.equal(direction(140,75,r).r,true);assert.equal(direction(10,75,r).l,true);assert.equal(direction(75,140,r).d,true);
assert.equal(direction(130,20,r).u,true);assert.equal(direction(130,20,r).r,true);
assert.equal(Object.values(direction(75,75,r)).some(Boolean),false);assert.deepEqual(direction(160,75,r),{});
assert.deepEqual(direction(5,5,{...r,width:0}),{});
console.log('OK glissement sur la croix, diagonales, centre et sortie');
