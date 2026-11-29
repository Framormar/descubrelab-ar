import { questions, gradeAnswers } from './education.js';

export class Quiz {
  constructor(container) { this.container = container; this.intro(); }
  intro() {
    this.answers = [];
    this.container.innerHTML = `<span class="eyebrow">CONECTA TUS DESCUBRIMIENTOS</span><div class="quiz-icon"><svg><use href="#i-quiz"/></svg></div><h2>La curiosidad también<br>se pone a prueba.</h2><p class="quiz-intro">Seis preguntas para descubrir cuánto has aprendido. Recibirás una explicación en cada respuesta, porque equivocarse también forma parte de la ciencia.</p><p class="quiz-intro">Sin cronómetro. Sin datos guardados. A tu ritmo.</p><button class="launch-button" id="quiz-start">Empezar evaluación</button>`;
    this.container.querySelector('#quiz-start').onclick = () => this.renderQuestion();
  }
  renderQuestion() {
    const index = this.answers.length, q = questions[index];
    this.container.innerHTML = `<span class="eyebrow">PREGUNTA ${index + 1} DE ${questions.length}</span><div class="quiz-progress" role="progressbar" aria-label="Preguntas respondidas" aria-valuemin="0" aria-valuemax="6" aria-valuenow="${index}"><div style="width:${index / questions.length * 100}%"></div></div><h2 tabindex="-1">${q.question}</h2><div class="quiz-options" role="group" aria-label="Opciones de respuesta">${q.options.map((o, i) => `<button class="quiz-option" data-index="${i}" data-letter="${'ABC'[i]}">${o}</button>`).join('')}</div><div id="quiz-feedback" aria-live="polite"></div><button class="launch-button" id="quiz-next" hidden>${index === questions.length - 1 ? 'Ver mi resultado' : 'Siguiente pregunta'}</button>`;
    this.container.querySelectorAll('.quiz-option').forEach(button => { button.onclick = () => this.answer(Number(button.dataset.index)); });
    this.container.querySelector('#quiz-next').onclick = () => this.answers.length < questions.length ? this.renderQuestion() : this.result();
    this.container.querySelector('h2').focus({ preventScroll: true });
  }
  answer(selected) {
    const q = questions[this.answers.length];
    this.answers.push(selected);
    this.container.querySelectorAll('.quiz-option').forEach((button, i) => {
      button.disabled = true;
      if (i === q.answer) button.classList.add('correct');
      else if (i === selected) button.classList.add('incorrect');
    });
    this.container.querySelector('#quiz-feedback').innerHTML = `<div class="quiz-feedback"><h3>${selected === q.answer ? '¡Conexión correcta!' : 'Una oportunidad para descubrir'}</h3><p>${selected !== q.answer ? `Respuesta correcta: ${q.options[q.answer]} ` : ''}${q.explanation}</p></div>`;
    this.container.querySelector('#quiz-next').hidden = false;
    this.container.querySelector('#quiz-next').focus({ preventScroll: true });
  }
  result() {
    const score = gradeAnswers(this.answers);
    const incorrect = questions.map((q, i) => ({ ...q, i })).filter(q => this.answers[q.i] !== q.answer);
    this.container.innerHTML = `<span class="eyebrow">EVALUACIÓN COMPLETADA</span><div class="score">${score}<small> / ${questions.length}</small></div><h2 tabindex="-1">${score === 6 ? 'Tienes una gran conexión con la ciencia.' : 'Cada descubrimiento cuenta.'}</h2><p class="quiz-intro">${score === 6 ? 'Has conectado todas las ideas. Ahora intenta explicar la reacción en cadena a alguien de tu clase.' : 'Revisa estas ideas y vuelve al laboratorio para observarlas en acción.'}</p>${incorrect.length ? `<h3>Lo que puedes seguir explorando</h3><ul class="review-list">${incorrect.map(q => `<li><strong>${q.question}</strong><p>Respuesta correcta: ${q.options[q.answer]} ${q.explanation}</p></li>`).join('')}</ul>` : ''}<button class="launch-button" id="quiz-retry">Volver a intentarlo</button>`;
    this.container.querySelector('#quiz-retry').onclick = () => this.intro();
    this.container.querySelector('h2').focus({ preventScroll: true });
  }
}
