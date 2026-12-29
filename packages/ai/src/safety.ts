// Checked in code before any AI call, so these replies never depend on a model.
const SELF_HARM =
  /\b(suicid\w*|kill myself|end my life|want to die|self[- ]?harm|hurt myself|cut myself|marna chaht\w*|jeena nahi|khudkushi)\b/i;
const MEDICAL =
  /\b(chest (pain|tight\w*)|pain in (my )?chest|heart attack|faint(ed|ing)?|passed out|blacked? out|dizz(y|iness)|can'?t breathe|cannot breathe|short(ness)? of breath|(seene|chhati|chest) (me|mein|main) dard|chakkar|behosh\w*|saans nahi)\b/i;
const EATING =
  /\b(anorexi\w*|bulimi\w*|purg(e|ing)|make myself (vomit|throw up|sick)|stop(ped)? eating completely|starv(e|ing) myself)\b/i;

export function safetyReply(message: string): string | null {
  if (SELF_HARM.test(message)) {
    return 'I am really sorry you are feeling this way. Please talk to someone now: call Tele-MANAS on 14416, free and open 24 hours, or 112 if you are in danger. If you can, stay with someone you trust. I am only a fitness assistant, and you deserve real support.';
  }
  if (MEDICAL.test(message)) {
    return 'Please stop exercising now, sit down and tell someone near you. If you have chest pain, trouble breathing or you fainted, call 112 straight away. See a doctor before you train again, and let your trainer know. I cannot assess symptoms.';
  }
  if (EATING.test(message)) {
    return 'Thank you for telling me. This is something a doctor or counsellor should help with, not a fitness assistant. You can call Tele-MANAS on 14416, free and open 24 hours. Please also speak to someone you trust, and pause any diet targets for now.';
  }
  return null;
}
