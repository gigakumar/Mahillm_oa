import { Check, Compass, Target } from 'lucide-react';

const benefits = [
  'Build a consistent GATE Mechanical practice habit',
  'Turn mistakes into focused revision sessions',
  'See the next best step in your preparation'
];

export default function AuthBrandPanel({ isSignup = false }) {
  return (
    <aside className="auth-brand-panel" aria-label="About MahiLLM">
      <div className="auth-brand-lockup">
        <div className="auth-brand-mark" aria-hidden="true">
          <img src="/logo.png" alt="" />
        </div>
        <span>MahiLLM <b>Prep</b></span>
      </div>

      <div className="auth-brand-copy">
        <p className="auth-eyebrow">GATE MECHANICAL · 2026</p>
        <h1>{isSignup ? 'A clearer way to prepare.' : 'Make every practice session count.'}</h1>
        <p>
          A focused workspace for mechanical engineering practice, revision, and exam readiness.
        </p>
      </div>

      <div className="auth-benefit-list">
        {benefits.map((benefit) => (
          <div className="auth-benefit" key={benefit}>
            <span><Check size={15} strokeWidth={3} /></span>
            {benefit}
          </div>
        ))}
      </div>

      <div className="auth-brand-visual" aria-hidden="true">
        <div className="auth-orbit auth-orbit--outer" />
        <div className="auth-orbit auth-orbit--inner" />
        <div className="auth-visual-core"><Target size={25} /></div>
        <div className="auth-visual-token auth-visual-token--one"><Compass size={16} /></div>
        <div className="auth-visual-token auth-visual-token--two">ME</div>
      </div>

      <p className="auth-brand-footer">Designed for deliberate, measurable progress.</p>
    </aside>
  );
}
