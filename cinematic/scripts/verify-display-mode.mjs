import assert from 'node:assert/strict';
import {displayMode} from '../public/display-mode.mjs';
const cases=[
 ['', 'prod',false,false,false],
 ['?mode=prod','prod',false,false,false],
 ['?mode=beta','beta',false,true,false],
 ['?mode=dev','dev',true,false,false],
 ['?debug=1','dev',true,false,true],
 ['?mode=prod&debug=1','prod',false,false,false],
 ['?mode=beta&debug=1','beta',false,true,false],
 ['?mode=dev&debug=1','dev',true,false,true],
 ['?quality=low','prod',false,false,false],
 ['?renderer=canvas&debug=1','dev',true,false,true],
 ['?mode=unknown','prod',false,false,false]
];
for(const [query,mode,diagnostics,betaMarker,expanded] of cases)assert.deepEqual(displayMode(query),{mode,diagnostics,betaMarker,expanded});
console.log('Display mode PASS: '+cases.length+' cases');
