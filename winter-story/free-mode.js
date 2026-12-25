// Preserve the original engine's validation, placement and recipes without debiting a wallet.
const FreeSupply=(()=>{
 function use(s,action){const {wallet,spent}=s;s.wallet=Number.MAX_SAFE_INTEGER;try{return action()}finally{s.wallet=wallet;s.spent=spent}}
 function delivery(h,o,elapsed,House){const gain=House.award(h,o);const extra=elapsed?1:0;h.tokens+=extra;return {gain,extra}}
 return {use,delivery};
})();
