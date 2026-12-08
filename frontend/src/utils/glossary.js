/** Plain-English explanations shown in the "?" Learn-more popovers. */
export const GLOSSARY = {
  zxcvbn:
    "zxcvbn is a password strength estimator built by Dropbox. Instead of counting symbols, it looks for real patterns attackers use - dictionary words, names, dates, keyboard walks - and scores 0 (terrible) to 4 (great).",
  entropy:
    "Entropy measures unpredictability in 'bits'. Each extra bit doubles the number of guesses needed. Formula: length × log2(number of possible characters). Under ~40 bits is weak; 60+ is solid; 80+ is excellent.",
  zxcvbnEntropy:
    "A more realistic entropy: log2 of the number of guesses zxcvbn thinks a smart attacker needs. It's usually much lower than the simple formula because real passwords have patterns.",
  ml: "Our own machine-learning model (TF-IDF character n-grams + Logistic Regression) trained on labelled passwords. It's a second opinion - see the About the Model page for its accuracy and limits.",
  hash: "A hash is a one-way fingerprint of data. SHA-1('password') always gives 5BAA61E4..., but you can't turn the hash back into the password (except by guessing).",
  kAnonymity:
    "k-anonymity means hiding in a crowd. We send only the first 5 characters of your password's hash. Hundreds of other passwords share that prefix, so the server can't tell which one you checked.",
  bruteForce:
    "Brute force means trying every possible combination: aaaa, aaab, aaac... It always works eventually - the question is whether it takes seconds or centuries.",
  dictionary:
    "A dictionary attack tries a list of known passwords, most popular first. '123456' is guessed on the very first try.",
  hybrid:
    "A rule-based (hybrid) attack takes dictionary words and applies the tricks humans use: capital first letter, @ instead of a, a year or '123' on the end.",
  stuffing:
    "Credential stuffing: attackers take email+password pairs leaked from one site and try them on others. If you reuse a breached password, this works instantly.",
  bcrypt:
    "bcrypt is a deliberately SLOW password-hashing function with a built-in salt. Sites that use it make offline cracking millions of times slower than fast hashes like MD5.",
  nist: "NIST SP 800-63B is the US government's digital identity guideline. It's the industry reference for password rules: favour length, block known-bad passwords, and drop forced complexity and expiry rules.",
  targeted:
    "In a targeted attack, the hacker knows something about you (from social media, for example) and builds a custom wordlist from your name, pet, birthday and team.",
};
