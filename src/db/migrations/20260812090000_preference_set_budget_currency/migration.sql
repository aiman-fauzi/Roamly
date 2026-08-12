-- Record the currency selected in the questionnaire and the stable legacy USD scale.
-- Existing rows intentionally remain null and are interpreted as USD at read time.
ALTER TABLE "preference_sets"
ADD COLUMN "budgetCurrency" VARCHAR(3),
ADD COLUMN "budgetBaseUsd" INTEGER;
