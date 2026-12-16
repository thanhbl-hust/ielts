/* ĐỀ MẪU (nội dung tự viết, không phải đề thật): mỗi dạng câu hỏi một nhóm.
   Dùng để tra cách khai báo từng dạng và để thử trình hiển thị.
   Kiểm tra: node tools/check-data.js tools/fixtures/all-types.js */
window.IELTS_DATA.tests["all-types"] = {
  id: "all-types",
  skill: "reading",
  title: "The Village Clock",
  source: { book: "Đề mẫu", test: 1, part: 1 },
  pdf: "assets/pdf/all-types.pdf",
  passage: {
    title: "The Village Clock",
    paragraphs: [
      { label: "A", sentences: [
        { text: "The village clock was built in 1850 by a local carpenter.", vi: "Chiếc đồng hồ của làng được một thợ mộc địa phương làm năm 1850." },
        { text: "It was made of oak and it lost ten minutes every day.", vi: "Nó làm bằng gỗ sồi và mỗi ngày chạy chậm mười phút." }
      ] },
      { label: "B", sentences: [
        { text: "In 1902 a teacher repaired the clock.", vi: "Năm 1902 một giáo viên đã sửa chiếc đồng hồ." },
        { text: "She replaced the wooden wheels with brass ones, and the clock became accurate.", vi: "Cô thay các bánh răng gỗ bằng bánh răng đồng thau, và đồng hồ chạy đúng giờ." }
      ] },
      { label: "C", sentences: [
        { text: "Today visitors pay a small fee to climb the tower.", vi: "Ngày nay khách tham quan trả một khoản phí nhỏ để leo lên tháp." },
        { text: "The money is spent on the garden, which many people prefer to the clock.", vi: "Số tiền đó được chi cho khu vườn, nơi nhiều người thích hơn cả chiếc đồng hồ." }
      ] }
    ]
  },
  groups: [
    { type: "matching-information", from: 1, to: 2,
      instructions: [{ text: "Which paragraph contains the following information?" }],
      options: ["A", "B", "C"],
      items: [{ q: 1, text: "a reference to a repair" }, { q: 2, text: "how money is used" }] },

    { type: "matching-headings", from: 3, to: 4,
      instructions: [{ text: "Choose the correct heading for each paragraph from the list of headings below." }],
      optionsTitle: "List of Headings",
      options: [["i", "A slow start"], ["ii", "Better parts"], ["iii", "A new owner"]],
      items: [{ q: 3, text: "Paragraph A" }, { q: 4, text: "Paragraph B" }] },

    { type: "matching-features", from: 5, to: 6,
      instructions: [{ text: "Match each action with the correct person, <b>A–C</b>." }],
      optionsTitle: "List of People",
      options: [["A", "the carpenter"], ["B", "the teacher"], ["C", "the visitors"]],
      items: [{ q: 5, text: "made the clock" }, { q: 6, text: "paid to go up the tower" }] },

    { type: "matching-sentence-endings", from: 7, to: 7,
      instructions: [{ text: "Complete the sentence with the correct ending, <b>A–B</b>, below." }],
      options: [["A", "was made of oak."], ["B", "was sold in 1902."]],
      items: [{ q: 7, text: "The first clock" }] },

    { type: "multiple-choice", from: 8, to: 8,
      instructions: [{ text: "Choose the correct letter, <b>A</b>, <b>B</b> or <b>C</b>." }],
      items: [{ q: 8, text: "What was wrong with the original clock?", options: [["A", "It was noisy."], ["B", "It was slow."], ["C", "It was small."]] }] },

    /* Chọn 2: `q` là mảng; mỗi câu một chữ cái, thứ tự không quan trọng. */
    { type: "multiple-choice", from: 9, to: 10,
      instructions: [{ text: "Choose <b>TWO</b> letters, <b>A–D</b>." }],
      items: [{ q: [9, 10], text: "Which <b>TWO</b> facts about the tower are mentioned?", options: [["A", "Visitors can climb it."], ["B", "It has a fee."], ["C", "It is closed."], ["D", "It was painted."]] }] },

    { type: "yes-no-not-given", from: 11, to: 12,
      instructions: [{ text: "Do the following statements agree with the claims of the writer?" }],
      options: [["YES", "if the statement agrees with the claims of the writer"], ["NO", "if the statement contradicts the claims of the writer"], ["NOT GIVEN", "if it is impossible to say what the writer thinks about this"]],
      items: [
        { q: 11, text: "The garden is more popular than the clock.", vi: "Khu vườn được ưa thích hơn chiếc đồng hồ." },
        { q: 12, text: "The garden is the largest in the region.", vi: "Khu vườn là lớn nhất trong vùng." }
      ] },

    /* Điền từ có danh sách cho sẵn: có `options` thì chỗ trống thành ô chọn, đáp án là chữ cái. */
    { type: "summary-completion", from: 13, to: 14,
      instructions: [{ text: "Complete the summary using the list of words, <b>A–D</b>, below.", vi: "Hoàn thành đoạn tóm tắt bằng danh sách từ A–D dưới đây." }],
      options: [["A", "brass"], ["B", "stone"], ["C", "accurate"], ["D", "silent"]],
      content: { title: "The repair", titleVi: "Việc sửa chữa", sections: [{ items: [
        { text: "The teacher used {13} for the wheels, so the clock was {14}.", vi: "Người giáo viên dùng (13) ______ cho các bánh răng, nên đồng hồ trở nên (14) ______." }
      ] }] } },

    { type: "sentence-completion", from: 15, to: 15, maxWords: 1, numberAllowed: true,
      instructions: [{ text: "Write <b>ONE WORD AND/OR A NUMBER</b> for each answer.", vi: "Viết MỘT TỪ VÀ/HOẶC MỘT SỐ cho mỗi đáp án." }],
      content: { sections: [{ items: [{ text: "Every day the clock lost {15}.", vi: "Mỗi ngày đồng hồ chậm (15) ______." }] }] } },

    { type: "table-completion", from: 16, to: 17, maxWords: 1,
      instructions: [{ text: "Complete the table below.", vi: "Hoàn thành bảng dưới đây." }],
      content: { table: { head: ["Year", "Material"], headVi: ["Năm", "Vật liệu"], rows: [
        [{ text: "1850", vi: "1850" }, { text: "{16}", vi: "(16) ______" }],
        [{ text: "1902", vi: "1902" }, { text: "wheels made of {17}", vi: "bánh răng làm bằng (17) ______" }]
      ] } } },

    { type: "flow-chart-completion", from: 18, to: 18, maxWords: 1,
      instructions: [{ text: "Complete the flow-chart below.", vi: "Hoàn thành sơ đồ dưới đây." }],
      content: { title: "Where the money goes", titleVi: "Tiền đi đâu", sections: [{ items: [
        { text: "Visitors pay a fee", vi: "Khách trả một khoản phí" },
        { text: "The money is spent on the {18}", vi: "Tiền được chi cho (18) ______" }
      ] }] } },

    { type: "short-answer", from: 19, to: 19, maxWords: 2,
      instructions: [{ text: "Answer the question below. Write <b>NO MORE THAN TWO WORDS</b>.", vi: "Trả lời câu hỏi. Viết KHÔNG QUÁ HAI TỪ." }],
      content: { sections: [{ items: [{ text: "Who built the clock? {19}", vi: "Ai đã làm chiếc đồng hồ? (19) ______" }] }] } }
  ],
  glossary: { words: {}, phrases: [] },
  answers: {
    1: { answer: "B", evidence: ["In 1902 a teacher repaired the clock."], paraphrase: [["a repair", "repaired the clock"]], explain: "Đoạn B nói về việc sửa đồng hồ." },
    2: { answer: "C", evidence: ["The money is spent on the garden, which many people prefer to the clock."], paraphrase: [["used", "spent"]], explain: "Đoạn C nói tiền được dùng cho khu vườn." },
    3: { answer: "i", evidence: ["it lost ten minutes every day"], paraphrase: [["slow", "lost ten minutes"]], explain: "Đồng hồ chạy chậm." },
    4: { answer: "ii", evidence: ["She replaced the wooden wheels with brass ones, and the clock became accurate."], paraphrase: [["better parts", "brass ones"]], explain: "Bộ phận tốt hơn." },
    5: { answer: "A", evidence: ["The village clock was built in 1850 by a local carpenter."], paraphrase: [["made", "built"]], explain: "Người thợ mộc làm đồng hồ." },
    6: { answer: "C", evidence: ["Today visitors pay a small fee to climb the tower."], paraphrase: [["go up", "climb"]], explain: "Khách tham quan trả phí." },
    7: { answer: "A", evidence: ["It was made of oak and it lost ten minutes every day."], paraphrase: [["the first clock", "the village clock"]], explain: "Đồng hồ làm bằng gỗ sồi." },
    8: { answer: "B", evidence: ["it lost ten minutes every day"], paraphrase: [["slow", "lost ten minutes"]], explain: "Mỗi ngày chậm mười phút." },
    9: { answer: "A", evidence: ["Today visitors pay a small fee to climb the tower."], paraphrase: [["can climb", "to climb"]], explain: "Khách được leo lên tháp." },
    10: { answer: "B", evidence: ["Today visitors pay a small fee to climb the tower."], paraphrase: [["has a fee", "pay a small fee"]], explain: "Phải trả phí." },
    11: { answer: "YES", evidence: ["which many people prefer to the clock"], paraphrase: [["more popular", "prefer"]], explain: "Nhiều người thích khu vườn hơn." },
    12: { answer: "NOT GIVEN", evidence: ["The money is spent on the garden, which many people prefer to the clock."], paraphrase: [["the largest", "(không có)"]], explain: "Bài không nói về diện tích." },
    13: { answer: "A", evidence: ["She replaced the wooden wheels with brass ones, and the clock became accurate."], paraphrase: [["used … for the wheels", "replaced the wooden wheels with"]], explain: "Bánh răng bằng đồng thau." },
    14: { answer: "C", evidence: ["the clock became accurate"], paraphrase: [["was", "became"]], explain: "Đồng hồ chạy đúng giờ." },
    15: { answer: "ten minutes", accept: ["10 minutes"], evidence: ["it lost ten minutes every day"], paraphrase: [["every day", "every day"]], explain: "Chậm mười phút.", leakVi: ["mười phút", "10 phút"] },
    16: { answer: "oak", evidence: ["It was made of oak and it lost ten minutes every day."], paraphrase: [["material", "made of"]], explain: "Gỗ sồi.", leakVi: ["gỗ sồi"] },
    17: { answer: "brass", evidence: ["She replaced the wooden wheels with brass ones, and the clock became accurate."], paraphrase: [["wheels made of", "brass ones"]], explain: "Đồng thau.", leakVi: ["đồng thau"] },
    18: { answer: "garden", evidence: ["The money is spent on the garden, which many people prefer to the clock."], paraphrase: [["spent on", "spent on"]], explain: "Khu vườn.", leakVi: ["khu vườn", "vườn"] },
    19: { answer: "local carpenter", accept: ["carpenter", "a carpenter"], evidence: ["The village clock was built in 1850 by a local carpenter."], paraphrase: [["built", "built"]], explain: "Một thợ mộc địa phương.", leakVi: ["thợ mộc"] }
  }
};
