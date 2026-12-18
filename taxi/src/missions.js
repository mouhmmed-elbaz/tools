/* تاكسي القاهرة — المهام القصيرة */
(function () {
  "use strict";
  // metric: العدّاد اللي بنقيس عليه، need: المطلوب، rw: مكافأة (ثواني، جنيه)
  const LIST = {
    downtown: [
      { metric: "trips", need: 2, text: "وصّل ٢ ركاب", rw: [6, 25] },
      { metric: "near", need: 3, text: "اعمل ٣ غرز", rw: [5, 20] },
      { metric: "money", need: 70, text: "اجمع ٧٠ جنيه", rw: [7, 0] },
    ],
    corniche: [
      { metric: "trips", need: 2, text: "وصّل ٢ ركاب على الكورنيش", rw: [6, 30] },
      { metric: "clean", need: 2, text: "وصّل ٢ من غير خبطة", rw: [8, 25] },
      { metric: "near", need: 4, text: "اعمل ٤ غرز", rw: [5, 30] },
    ],
    narrow: [
      { metric: "clean", need: 1, text: "وصّل راكب من غير خبطة", rw: [7, 25] },
      { metric: "near", need: 3, text: "اعمل ٣ غرز في الحواري", rw: [6, 25] },
      { metric: "money", need: 90, text: "اجمع ٩٠ جنيه", rw: [8, 0] },
    ],
  };
  window.Missions = {
    LIST: LIST,
    forDistrict: function (id) { return (LIST[id] || LIST.downtown).slice(); },
  };
})();
