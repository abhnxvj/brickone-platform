/* Graceful fallback if external libs are blocked (sandboxed preview / offline):
   stops a missing CDN from throwing and halting the whole app (which left tables empty). */
(function(){
  if (typeof window.Chart === 'undefined') {
    var NoChart = function(){ return { destroy:function(){}, update:function(){}, resize:function(){},
      render:function(){}, reset:function(){}, data:{labels:[],datasets:[]}, options:{} }; };
    NoChart.register=function(){}; NoChart.defaults={font:{},plugins:{},scale:{},elements:{}}; NoChart.helpers={};
    window.Chart = NoChart;
  }
  if (typeof window.supabase === 'undefined') {
    var _noAuth = {
      onAuthStateChange:function(){ return { data:{ subscription:{ unsubscribe:function(){} } } }; },
      getSession:function(){ return Promise.resolve({ data:{ session:null } }); },
      getUser:function(){ return Promise.resolve({ data:{ user:null } }); },
      signOut:function(){ return Promise.resolve({ error:null }); },
      signInWithOAuth:function(){ return Promise.resolve({ data:null, error:{ message:'offline' } }); },
      signInWithPassword:function(){ return Promise.resolve({ data:null, error:{ message:'offline' } }); },
      signUp:function(){ return Promise.resolve({ data:null, error:{ message:'offline' } }); },
      resetPasswordForEmail:function(){ return Promise.resolve({ error:null }); }
    };
    window.supabase = { createClient:function(){ return {
      auth:_noAuth,
      from:function(){ return { insert:function(){ return Promise.resolve({ error:null }); },
        select:function(){ return Promise.resolve({ data:[], error:null }); } }; }
    }; } };
  }
})();
