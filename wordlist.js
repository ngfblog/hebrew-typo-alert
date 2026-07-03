// רשימת מילים אנגליות נפוצות - אם המילה שהוקלדה נמצאת ברשימה, לא מתריעים
// (רשימה חלקית בכוונה - עדיף פחות false-positives על חשבון פספוס מקרים נדירים)
const COMMON_ENGLISH_WORDS = new Set([
  "a","i","in","is","it","of","to","on","at","by","or","an","as","be","we","he",
  "if","do","go","no","so","up","us","am","my","me","the","and","for","are","but",
  "not","you","all","can","had","her","was","one","our","out","day","get","has",
  "him","his","how","man","new","now","old","see","two","way","who","boy","did",
  "its","let","put","say","she","too","use","that","with","have","this","will",
  "your","from","they","know","want","been","good","much","some","time","very",
  "when","come","here","just","like","long","make","many","over","such","take",
  "than","them","well","were","what","this","code","test","link","user","name",
  "email","login","admin","http","https","www","com","org","net","github","google",
  "search","click","enter","password","yes","no","ok","hello","hi","bye","thanks",
  "please","help","file","folder","open","close","save","edit","new","delete",
  "true","false","null","function","const","let","var","return","import","export",
  "class","public","private","static","void","string","int","float","bool"
]);
