<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function respond(int $status, array $body): never { http_response_code($status); echo json_encode($body); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405,['ok'=>false,'error'=>'method']);
$origin=$_SERVER['HTTP_ORIGIN']??'';
if ($origin && !in_array($origin,['https://www.huxentech.com','https://huxentech.com'],true)) respond(403,['ok'=>false,'error'=>'origin']);
$raw=file_get_contents('php://input',false,null,0,20001);
if (strlen($raw)>20000) respond(413,['ok'=>false,'error'=>'too_large']);
$d=json_decode($raw,true); if (!is_array($d)) respond(400,['ok'=>false,'error'=>'bad_json']);
if (!empty($d['hp'])) respond(200,['ok'=>true]);
if (!isset($d['t']) || !is_numeric($d['t']) || $d['t']<2500) respond(400,['ok'=>false,'error'=>'too_fast']);
$clean=fn($v,$n)=>is_string($v)?mb_substr(trim(preg_replace('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u','',$v)),0,$n):'';
$name=$clean($d['name']??'',100); $email=$clean($d['email']??'',254); $form=($d['form']??'')==='audit'?'audit':'contact';
$services=$d['services']??[]; if (!is_array($services)) $services=[$services]; $services=array_values(array_filter(array_map(fn($v)=>$clean($v,80),array_slice($services,0,12))));
$website=$clean($d['website']??'',300);
$lang=($d['lang']??'')==='zh'?'zh':'en';
$markets=$d['markets']??($d['market']??[]); if (!is_array($markets)) $markets=[$markets]; $markets=implode(', ',array_filter(array_map(fn($v)=>$clean($v,80),array_slice($markets,0,12))));
$industry=$clean($d['industry']??'',160); $consent=($d['consent']??false)===true;
if (!$name || !filter_var($email,FILTER_VALIDATE_EMAIL) || ($form==='contact' && !$services) || ($form==='audit' && (!filter_var($website,FILTER_VALIDATE_URL) || !in_array(strtolower(parse_url($website,PHP_URL_SCHEME)??''),['http','https'],true))) || ($form==='audit' && $lang==='zh' && array_key_exists('consent',$d) && (!$markets || !$industry || !$consent))) respond(422,['ok'=>false,'error'=>'validation']);
$rateDir='/home/huxentech.com/lead-rate'; if (!is_dir($rateDir)) respond(503,['ok'=>false,'error'=>'unavailable']);
$f=fopen($rateDir.'/'.hash('sha256',$_SERVER['REMOTE_ADDR']??'unknown'),'c+'); if (!$f || !flock($f,LOCK_EX)) respond(503,['ok'=>false,'error'=>'unavailable']);
$times=json_decode(stream_get_contents($f),true)?:[]; $now=time(); $times=array_values(array_filter($times,fn($v)=>is_int($v)&&$v>$now-600));
if (count($times)>=5) {flock($f,LOCK_UN);fclose($f);respond(429,['ok'=>false,'error'=>'rate_limited']);}
$times[]=$now; ftruncate($f,0); rewind($f); fwrite($f,json_encode($times)); fflush($f); flock($f,LOCK_UN); fclose($f);
$company=$clean($d['company']??'',160); $phone=$clean($d['phone']??'',40); $message=$clean($d['message']??'',4500); $goal=$clean($d['goal']??'',160);
$notes="Website enquiry ($form, $lang)\nWebsite: $website\nIndustry: $industry\nTarget markets: $markets\nGoal: $goal\nServices: ".implode(', ',$services)."\n".($form==='audit' && $lang==='zh' && $consent ? "Privacy consent: yes\n" : '')."Page: ".$clean($d['page']??'',200)."\n\n".($message ?: 'No additional message provided.');
$notes=mb_substr($notes,0,5000);
$payload=['name'=>$name,'email'=>$email,'company'=>$company,'phone'=>$phone,'service'=>mb_substr(implode(', ',$services),0,255),'message'=>$notes,'source'=>'contact_form'];
$ch=curl_init('https://api.huxentech.com/api/contact'); curl_setopt_array($ch,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>json_encode($payload),CURLOPT_HTTPHEADER=>['Accept: application/json','Content-Type: application/json'],CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>15]); $result=curl_exec($ch); $code=curl_getinfo($ch,CURLINFO_HTTP_CODE); curl_close($ch);
if ($result===false || $code!==201) {error_log('HUXENTECH enquiry CRM failure HTTP '.$code);respond(502,['ok'=>false,'error'=>'storage']);}
$subject='HUXENTECH website enquiry'; $body="Name: $name\nEmail: $email\nCompany: $company\nPhone: $phone\n\n$notes";
$sent=mail('info@huxentech.com',$subject,$body,"From: HUXENTECH Website <info@huxentech.com>\r\nReply-To: $email\r\nContent-Type: text/plain; charset=UTF-8");
if (!$sent) error_log('HUXENTECH enquiry stored but notification could not be queued');
respond(200,['ok'=>true,'stored'=>true,'email'=>$sent?'queued':'failed']);
