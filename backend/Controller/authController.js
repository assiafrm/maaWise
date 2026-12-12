const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../Modal/UserModal");
const wilayasData = require("../jsonfiles/algeria_wilayas_communes_clean_3.json");

const wilayaCommunesMap = new Map();
const validCommunesSet = new Set();

for (const wilaya of wilayasData) {
  const wilayaCode = String(wilaya.code_wilaya).padStart(2, "0");
  const communeCodes = [];

  for (const commune of wilaya.communes || []) {
    communeCodes.push(commune.code_commune);
    validCommunesSet.add(commune.code_commune);
  }

  wilayaCommunesMap.set(wilayaCode, communeCodes);
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_Secret, { expiresIn: "7d" });
};

const sanitizeUser = (user) => {
  const userObj = typeof user.toObject === "function" ? user.toObject() : { ...user };
  delete userObj.password;
  return userObj;
};

const isNonEmptyString = (val) => typeof val === "string" && val.trim().length > 0;

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { role, email, password, commune, firstName, lastName, companyName } = req.body || {};

    if (role !== "citizen" && role !== "bulk_consumer") {
      return res.status(400).json({
        success: false,
        message: "Rôle invalide. Seuls 'citizen' et 'bulk_consumer' sont autorisés.",
      });
    }

    if (!isNonEmptyString(email) || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Adresse email invalide ou manquante.",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Le mot de passe doit contenir au moins 8 caractères.",
      });
    }

    if (!isNonEmptyString(commune) || !validCommunesSet.has(commune.trim())) {
      return res.status(400).json({
        success: false,
        message: "Code commune invalide ou inconnu.",
      });
    }

    if (role === "citizen" && (!isNonEmptyString(firstName) || !isNonEmptyString(lastName))) {
      return res.status(400).json({
        success: false,
        message: "Les champs 'firstName' et 'lastName' sont obligatoires pour un citoyen.",
      });
    }

    if (role === "bulk_consumer" && !isNonEmptyString(companyName)) {
      return res.status(400).json({
        success: false,
        message: "Le champ 'companyName' est obligatoire pour un gros consommateur.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Cet email est déjà utilisé.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userData = {
      role,
      email: normalizedEmail,
      password: hashedPassword,
      commune: commune.trim(),
    };

    if (role === "citizen") {
      userData.firstName = firstName.trim();
      userData.lastName = lastName.trim();
    } else {
      userData.companyName = companyName.trim();
    }

    const user = await User.create(userData);
    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Cet email est déjà utilisé.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Erreur serveur lors de l'inscription.",
    });
  }
};

// POST /api/auth/operator/register
const operatorRegister = async (req, res) => {
  let finalCommunes = [];

  try {
    const { operatorName, email, password, inviteCode, fullWilayas, communes } = req.body || {};

    if (
      !process.env.OPERATOR_INVITE_CODE ||
      typeof inviteCode !== "string" ||
      inviteCode !== process.env.OPERATOR_INVITE_CODE
    ) {
      return res.status(403).json({
        success: false,
        message: "Code d'invitation invalide ou manquant.",
      });
    }

    if (!isNonEmptyString(operatorName)) {
      return res.status(400).json({
        success: false,
        message: "Le champ 'operatorName' est obligatoire.",
      });
    }

    if (!isNonEmptyString(email) || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Adresse email invalide ou manquante.",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Le mot de passe doit contenir au moins 8 caractères.",
      });
    }

    if (fullWilayas !== undefined && !Array.isArray(fullWilayas)) {
      return res.status(400).json({
        success: false,
        message: "Le champ 'fullWilayas' doit être un tableau de codes wilaya.",
      });
    }

    if (communes !== undefined && !Array.isArray(communes)) {
      return res.status(400).json({
        success: false,
        message: "Le champ 'communes' doit être un tableau de codes commune.",
      });
    }

    const invalidCodes = [];
    const expandedCommunes = [];
    const directCommunes = [];

    for (const wilayaCode of fullWilayas || []) {
      if (typeof wilayaCode !== "string" || !wilayaCommunesMap.has(wilayaCode.trim())) {
        invalidCodes.push(wilayaCode);
      } else {
        expandedCommunes.push(...wilayaCommunesMap.get(wilayaCode.trim()));
      }
    }

    for (const communeCode of communes || []) {
      if (typeof communeCode !== "string" || !validCommunesSet.has(communeCode.trim())) {
        invalidCodes.push(communeCode);
      } else {
        directCommunes.push(communeCode.trim());
      }
    }

    if (invalidCodes.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Certains codes wilaya ou commune sont invalides.",
        invalidCodes: [...new Set(invalidCodes)],
      });
    }

    finalCommunes = [...new Set([...expandedCommunes, ...directCommunes])];

    if (finalCommunes.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Au moins une commune est requise.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "Cet email est déjà utilisé.",
      });
    }

    const conflictingOperators = await User.find({
      role: "operator",
      communes: { $in: finalCommunes },
    }).select("communes");

    if (conflictingOperators.length > 0) {
      const finalSet = new Set(finalCommunes);
      const conflicts = [
        ...new Set(
          conflictingOperators.flatMap((op) =>
            (op.communes || []).filter((code) => finalSet.has(code))
          )
        ),
      ];

      return res.status(409).json({
        success: false,
        message: "Une ou plusieurs communes sont déjà attribuées à un autre opérateur.",
        conflicts,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const operator = await User.create({
      role: "operator",
      operatorName: operatorName.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      communes: finalCommunes,
    });

    const token = generateToken(operator._id);

    return res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(operator),
    });
  } catch (err) {
    if (err.code === 11000) {
      if (err.keyPattern && err.keyPattern.email) {
        return res.status(409).json({
          success: false,
          message: "Cet email est déjà utilisé.",
        });
      }

      if (err.keyPattern && err.keyPattern.communes) {
        let conflicts = [];
        try {
          const conflictingOperators = await User.find({
            role: "operator",
            communes: { $in: finalCommunes },
          }).select("communes");

          const finalSet = new Set(finalCommunes);
          conflicts = [
            ...new Set(
              conflictingOperators.flatMap((op) =>
                (op.communes || []).filter((code) => finalSet.has(code))
              )
            ),
          ];
        } catch (_) {
          conflicts = err.keyValue?.communes ? [err.keyValue.communes] : [];
        }

        return res.status(409).json({
          success: false,
          message: "Une ou plusieurs communes sont déjà attribuées à un autre opérateur.",
          conflicts: conflicts.length > 0 ? conflicts : [err.keyValue?.communes].filter(Boolean),
        });
      }

      return res.status(409).json({
        success: false,
        message: "Conflit de données (doublon).",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Erreur serveur lors de l'inscription de l'opérateur.",
    });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!isNonEmptyString(email) || typeof password !== "string" || password.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Email et mot de passe requis.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Email ou mot de passe incorrect.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Email ou mot de passe incorrect.",
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Erreur serveur lors de la connexion.",
    });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Non authentifié.",
      });
    }

    return res.status(200).json({
      success: true,
      user: sanitizeUser(req.user),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Erreur serveur lors de la récupération du profil.",
    });
  }
};

module.exports = {
  register,
  operatorRegister,
  login,
  getMe,
};
