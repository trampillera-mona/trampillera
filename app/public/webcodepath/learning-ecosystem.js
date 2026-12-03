(function(){"use strict";
const keys=["eyebrow","headline","intro","assistant","lab","knowledge","passport","question","questionHelp","prepare"],packs={"en":["TRAMPILLERA · LEARNING ECOSYSTEM","Beyond the stream. Into real capability.","A connected learning workspace guided by JARVISER and grounded in verified progress.","JARVISER Learning Assistant","CODE LAB","Knowledge Engine","Learning Passport","What are you trying to understand?","Prepare a learning question. This preview does not send data to an AI model.","PREPARE QUESTION"],"ru":["TRAMPILLERA · ОБРАЗОВАТЕЛЬНАЯ ЭКОСИСТЕМА","От просмотра — к настоящим навыкам.","Единая учебная среда под руководством JARVISER с проверяемыми результатами.","ИИ-помощник JARVISER","ЛАБОРАТОРИЯ КОДА","Механизм знаний","Образовательный паспорт","Что вы хотите понять?","Подготовьте учебный вопрос. Данные не отправляются ИИ-модели.","ПОДГОТОВИТЬ ВОПРОС"],"sr":["TRAMPILLERA · OBRAZOVNI EKOSISTEM","Od sadržaja do stvarnih veština.","Povezano okruženje za učenje uz JARVISER i proverljiv napredak.","JARVISER AI asistent","CODE LAB","Knowledge Engine","Learning Passport","Šta želite da razumete?","Pripremite pitanje. Podaci se ne šalju AI modelu.","PRIPREMI PITANJE"],"uk":["TRAMPILLERA · ОСВІТНЯ ЕКОСИСТЕМА","Від перегляду — до справжніх навичок.","Єдине навчальне середовище з JARVISER і перевірюваними результатами.","ШІ-помічник JARVISER","ЛАБОРАТОРІЯ КОДУ","Механізм знань","Освітній паспорт","Що ви хочете зрозуміти?","Підготуйте запитання. Дані не надсилаються ШІ-моделі.","ПІДГОТУВАТИ ЗАПИТАННЯ"],"de":["TRAMPILLERA · LERNÖKOSYSTEM","Vom Stream zu echten Fähigkeiten.","Ein Lernbereich mit JARVISER und überprüfbarem Fortschritt.","JARVISER-Lernassistent","CODE-LABOR","Wissensmaschine","Lernpass","Was möchtest du verstehen?","Bereite eine Lernfrage vor. Es werden keine Daten an ein KI-Modell gesendet.","FRAGE VORBEREITEN"],"fr":["TRAMPILLERA · ÉCOSYSTÈME D’APPRENTISSAGE","Du flux aux compétences réelles.","Un espace avec JARVISER et des progrès vérifiables.","Assistant pédagogique JARVISER","LABORATOIRE DE CODE","Moteur de connaissances","Passeport d’apprentissage","Que souhaitez-vous comprendre ?","Préparez une question. Aucune donnée n’est envoyée à un modèle IA.","PRÉPARER LA QUESTION"],"es":["TRAMPILLERA · ECOSISTEMA DE APRENDIZAJE","Del flujo a las habilidades reales.","Un espacio con JARVISER y progreso verificable.","Asistente de aprendizaje JARVISER","LABORATORIO DE CÓDIGO","Motor de conocimiento","Pasaporte de aprendizaje","¿Qué quieres comprender?","Prepara una pregunta. No se envían datos a un modelo de IA.","PREPARAR PREGUNTA"],"it":["TRAMPILLERA · ECOSISTEMA DI APPRENDIMENTO","Dallo stream alle competenze reali.","Uno spazio con JARVISER e progressi verificabili.","Assistente didattico JARVISER","LABORATORIO DI CODICE","Motore della conoscenza","Passaporto di apprendimento","Cosa vuoi capire?","Prepara una domanda. Nessun dato viene inviato a un modello IA.","PREPARA DOMANDA"],"pt":["TRAMPILLERA · ECOSSISTEMA DE APRENDIZAGEM","Do fluxo às competências reais.","Um espaço com JARVISER e progresso verificável.","Assistente de aprendizagem JARVISER","LABORATÓRIO DE CÓDIGO","Motor de conhecimento","Passaporte de aprendizagem","O que pretende compreender?","Prepare uma pergunta. Nenhum dado é enviado para um modelo de IA.","PREPARAR PERGUNTA"],"zh":["TRAMPILLERA · 学习生态系统","从观看走向真正的能力。","由 JARVISER 指导、进度可验证的互联学习空间。","JARVISER 学习助手","代码实验室","知识引擎","学习护照","你想理解什么？","准备一个问题。此操作不会向 AI 模型发送数据。","准备问题"],"ja":["TRAMPILLERA · 学習エコシステム","視聴から、本物のスキルへ。","JARVISERが導き、成果を検証できる学習環境。","JARVISER学習アシスタント","コードラボ","ナレッジエンジン","ラーニングパスポート","何を理解したいですか？","質問を準備します。AIモデルにデータは送信されません。","質問を準備"],"ar":["TRAMPILLERA · منظومة التعلّم","من المشاهدة إلى المهارات الحقيقية.","مساحة تعلم مترابطة بإرشاد JARVISER وتقدم قابل للتحقق.","مساعد التعلّم JARVISER","مختبر البرمجة","محرك المعرفة","جواز التعلّم","ما الذي تريد فهمه؟","جهّز سؤالاً. لن تُرسل بيانات إلى نموذج ذكاء اصطناعي.","جهّز السؤال"]};
const selector=document.getElementById("learningLanguage");
function applyLanguage(code){
 const lang=Object.prototype.hasOwnProperty.call(packs,code)?code:"en";
 const values=packs[lang],dict=Object.fromEntries(keys.map((key,index)=>[key,values[index]]));
 document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";
 document.querySelectorAll("[data-i18n]").forEach(el=>{if(dict[el.dataset.i18n])el.textContent=dict[el.dataset.i18n]});
 if(selector)selector.value=lang;
 try{localStorage.setItem("webcodepath-language",lang)}catch{}
}
let initial="en";try{initial=localStorage.getItem("webcodepath-language")||"en"}catch{}
applyLanguage(initial);
selector&&selector.addEventListener("change",event=>applyLanguage(event.target.value));
document.getElementById("suitePrepare").addEventListener("click",()=>{
 const question=document.getElementById("suiteQuestion").value.trim();
 const output=document.getElementById("suiteOutput");
 const lang=selector?selector.value:"en";
 const messages={
 en:question?"Question prepared locally. AI is not connected; no answer was generated.":"Enter a question first.",
 ru:question?"Вопрос подготовлен локально. ИИ не подключён, ответ не генерировался.":"Сначала введите вопрос.",
 sr:question?"Pitanje je pripremljeno lokalno. AI nije povezan; odgovor nije generisan.":"Prvo unesite pitanje.",
 uk:question?"Запитання підготовлено локально. ШІ не підключений, відповідь не створювалася.":"Спочатку введіть запитання.",
 de:question?"Frage lokal vorbereitet. KI nicht verbunden; keine Antwort erstellt.":"Bitte zuerst eine Frage eingeben.",
 fr:question?"Question préparée localement. IA non connectée ; aucune réponse générée.":"Saisissez d’abord une question.",
 es:question?"Pregunta preparada localmente. IA no conectada; no se generó respuesta.":"Escribe primero una pregunta.",
 it:question?"Domanda preparata localmente. IA non connessa; nessuna risposta generata.":"Inserisci prima una domanda.",
 pt:question?"Pergunta preparada localmente. IA não ligada; nenhuma resposta gerada.":"Introduza primeiro uma pergunta.",
 zh:question?"问题已在本地准备。AI 未连接，因此没有生成答案。":"请先输入问题。",
 ja:question?"質問をローカルで準備しました。AI未接続のため回答は生成されていません。":"先に質問を入力してください。",
 ar:question?"تم تجهيز السؤال محلياً. الذكاء الاصطناعي غير متصل ولم تُنشأ إجابة.":"أدخل سؤالاً أولاً."
 };
 output.textContent=messages[lang]||messages.en;
});
document.getElementById("suiteQuestion").addEventListener("keydown",event=>{if(event.key==="Enter")document.getElementById("suitePrepare").click()});
})();