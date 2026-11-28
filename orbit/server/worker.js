import {api,D1Store} from './api.js';
export default {async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname.startsWith('/api/'))return api(new D1Store(env.DB))(request);
  return env.ASSETS.fetch(request);
}};
