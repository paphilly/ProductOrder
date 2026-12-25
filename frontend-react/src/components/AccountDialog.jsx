import {useEffect,useRef,useState} from 'react';
import {api} from '../lib/api';

export default function AccountDialog({kind,info,close}) {
  const ref=useRef(null);
  useEffect(()=>{ref.current.showModal()},[]);
  const help=kind==='help';
  return <dialog ref={ref} className={help?'help-dialog':'admin-dialog'} onCancel={close} aria-label={help?'Need info?':'User Administration'}>
    {help?<><h2>Need info?</h2>Write to Konark Grocers if any queries!
      <p><a href="mailto:test@konarkgrocers.net">Send email</a></p>
      <footer><button onClick={close}>Ok</button></footer></>:<CreateUser info={info} close={close}/>}
  </dialog>
}

function CreateUser({info,close}) {
  const [checked,check]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,notify]=useState('');
  async function submit(event){
    event.preventDefault();
    const form=event.currentTarget;
    const data=new FormData(form);
    const username=data.get('username').trim();
    if(!username || busy)return;
    const url='/administration/users/user?'+new URLSearchParams({username});
    setBusy(true);
    try {
      if(!checked){
        const result=await api(url,{method:'POST',body:null});
        if(result.data.UserExists!==false)throw Error('Username unavailable');
        check(username);notify('');return;
      }
      const selected=key=>Object.fromEntries(data.getAll(key).map(name=>[name,info[key][name]]));
      const {firstname,lastname,email,role,password}=Object.fromEntries(data);
      const profile={firstname,lastname,email,role,stores:selected('stores'),locations:selected('locations'),pages:data.getAll('pages')};
      if(['stores','locations','pages'].some(k=>!data.getAll(k).length))throw Error('Select stores, locations and pages.');
      const result=await api(url,{method:'POST',body:{username,password,role,status:'true',userJSON:JSON.stringify(profile)}});
      if(!result.data.UserCreationSuccess)throw Error('User creation failed');
      form.reset();check('');notify('User created successfully');
    } catch(e){notify(e.message)} finally {setBusy(false)}
  }
  return <form onSubmit={submit}>
    <h2>Create User　 <button type="button" disabled title="No update API available">Update User</button></h2>
    <label>Username<input name="username" required readOnly={!!checked||busy}/></label>
    <p role="status">{message}</p>
    {checked && <div className="permissions"><div>{['Password','Firstname','Lastname','Email'].map(s=><label key={s}>{s}<input required name={s.toLowerCase()} type={s==='Password'?'password':s==='Email'?'email':'text'}/></label>)}</div>
    <div>{Object.entries({role:['User','Admin'],stores:Object.keys(info.stores||{}),locations:Object.keys(info.locations||{}),pages:info.pages||[]}).map(([key,list])=>
      <fieldset key={key}><legend>{key==='role'?'User Type Role':'Select '+key}</legend>{list.map(v=><label key={v}><input type={key==='role'?'radio':'checkbox'} required={key==='role'} name={key} value={key==='role'?v.toLowerCase():v}/>{v}</label>)}</fieldset>)}</div></div>}
    <footer><button className="primary-button" disabled={busy}>{checked?'Create':'Check username'}</button><button type="button" onClick={close}>Close</button></footer>
  </form>
}
