const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const { test } = require('node:test')
const ctx = vm.createContext({ addEventListener() {}, TextEncoder, TextDecoder, URL, URLSearchParams, atob, btoa })
vm.runInContext(fs.readFileSync(path.join(__dirname, '../worker.js'), 'utf8') + `;globalThis.T={
  state:typeof ownTLSFragmentState==='function'?ownTLSFragmentState:null,
  apply:typeof applyOwnTLSFragments==='function'?applyOwnTLSFragments:null,
  normalizeOwnNode,ownToSB,ownCompatibility
}`, ctx)
const T = ctx.T, copy = v => JSON.parse(JSON.stringify(v))
const node = { name:'TLS form',type:'vless',s:'safe.example',p:443,u:'11111111-2222-3333-4444-555555555555',security:'tls',net:'tcp',flow:'',encryption:'none' }
const state = n => { assert.equal(typeof T.state,'function'); return copy(T.state(n)) }
const apply = (n, initial, values, changed = true) => { assert.equal(typeof T.apply,'function'); return copy(T.apply(n,initial,values,changed)) }

test('visual TLS fields extract existing values without changing unrelated client settings', () => {
  const n = { ...node,clientOptions:{singbox:{tls:{fragment:true,record_fragment:true,fragment_fallback_delay:'750ms'}},xray:{finalmask:{tcp:[{type:'fragment'}]}}} }
  const before = JSON.stringify(n), s = state(n)
  assert.deepEqual(s.values,{fragment:true,recordFragment:true,delay:'750ms'})
  assert.deepEqual(s.clientOptions,{xray:{finalmask:{tcp:[{type:'fragment'}]}}})
  assert.equal(JSON.stringify(n),before)
  assert.deepEqual(apply({...node,clientOptions:s.clientOptions},s,s.values,false).node.clientOptions,n.clientOptions)
})

test('visual TLS changes save through the existing schema and reach sing-box output', () => {
  const s = state(node), result = apply(node,s,{fragment:true,recordFragment:false,delay:'650ms'})
  assert.ok(result.node,result.err)
  const normalized = T.normalizeOwnNode(result.node)
  assert.ok(normalized.node,normalized.err)
  const output = T.ownToSB(normalized.node)
  assert.equal(output.tls.fragment,true)
  assert.equal(output.tls.fragment_fallback_delay,'650ms')
  assert.equal(output.tls.record_fragment,undefined)
  assert.ok(T.ownCompatibility(normalized.node).some(w => w.format === 'clash'))
})

test('disabling TLS fragmentation removes its delay and preserves independent record fragmentation', () => {
  const n = {...node,clientOptions:{singbox:{tls:{fragment:true,record_fragment:true,fragment_fallback_delay:'500ms'}}}}, s = state(n)
  const result = apply({...node,clientOptions:s.clientOptions},s,{fragment:false,recordFragment:true,delay:'500ms'})
  assert.deepEqual(result.node.clientOptions,{singbox:{tls:{record_fragment:true}}})
  const cleared = apply({...node,clientOptions:s.clientOptions},s,{fragment:false,recordFragment:false,delay:'500ms'})
  assert.equal(cleared.node.clientOptions,undefined)
})

test('manual JSON conflicts cannot silently override visual TLS controls', () => {
  const s = state(node), n = {...node,clientOptions:{singbox:{tls:{fragment:true}}}}
  const result = apply(n,s,{fragment:false,recordFragment:false,delay:''})
  assert.ok(result.err)
  assert.equal(result.field,'oclientoptions')
  const invalid = apply(node,s,{fragment:true,recordFragment:false,delay:'tomorrow'})
  assert.ok(invalid.err)
  assert.equal(invalid.field,'ofragmentdelay')
})
