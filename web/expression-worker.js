import * as ort from '/ort/ort.wasm.min.mjs'
import {distribution} from './lib/expression.js'

ort.env.logLevel='error'
ort.env.wasm.wasmPaths=self.location.origin+'/ort/'
ort.env.wasm.numThreads=1
ort.env.wasm.proxy=false
try{
  const session=await ort.InferenceSession.create('/assets/expression.onnx',{executionProviders:['wasm']})
  onmessage=async({data:{id,t,generation,input}})=>{
    const begin=performance.now()
    try{
      const result=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',input,[1,3,112,112])})
      const scores=distribution(result[session.outputNames[0]].data)
      postMessage({id,t,generation,scores,ms:+(performance.now()-begin).toFixed(2)})
    }catch{postMessage({error:true})}
  }
  postMessage({ready:true})
}catch{postMessage({error:true})}
