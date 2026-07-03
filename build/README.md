# בניית המודל מחדש

`build_model.py` בונה את `model.js` מתוך שתי רשימות תדירות מילים אמיתיות
(אנגלית ועברית) מהפרויקט hermitdave/FrequencyWords (קורפוס OpenSubtitles):

```
git clone --depth 1 https://github.com/hermitdave/FrequencyWords
# יצירת model.json מתוך content/2016/en/en_50k.txt ו-content/2016/he/he_50k.txt
python3 build_model.py
# ואז להמיר ל-model.js (עטיפת "const HTA_MODEL = ...;")
```

אפשר לשפר את הדיוק על ידי: הגדלת מספר המילים שנלקחות מכל שפה (כרגע 8000),
שינוי משקל ההחלקה (ALPHA), או הוספת קורפוס גדול יותר/עדכני יותר לעברית.
