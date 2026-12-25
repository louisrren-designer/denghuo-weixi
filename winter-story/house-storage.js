const houseStorage={getItem:k=>window.localStorage.getItem(k),setItem:(k,v)=>window.localStorage.setItem(k,v),removeItem:k=>window.localStorage.removeItem(k)};
const house=House.read(houseStorage), saveHouse=()=>House.save(houseStorage,house);
