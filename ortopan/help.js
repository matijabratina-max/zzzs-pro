(() => {
 const dialog=document.getElementById('guide')
 const topics=[...dialog.querySelectorAll('details')]
 const list=dialog.querySelector('.topics')
 let trigger
 for(const button of document.querySelectorAll('[data-help]')){
  button.setAttribute('aria-haspopup','dialog')
  button.setAttribute('aria-controls','guide')
  button.addEventListener('click',()=>{
   trigger=button
   const target=topics.find(t=>t.id===button.dataset.help)||topics[0]
   for(const topic of topics)topic.open=topic===target
   dialog.showModal()
   list.scrollTop=target.offsetTop
  })
 }
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclose=()=>trigger?.focus({preventScroll:true})
})()
