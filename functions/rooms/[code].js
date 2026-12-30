export function onRequestGet({request,env,params}){
 const code=params.code;
 if(!/^[A-Z2-9]{8}$/.test(code)||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('Invalid room',{status:400});
 if(request.headers.get('Origin')!==new URL(request.url).origin)return new Response('Invalid origin',{status:403});
 if(!env.ROOMS)return new Response('Rooms not configured',{status:503});
 return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
}
