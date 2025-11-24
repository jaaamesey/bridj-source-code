# sudo sh  ./generator/multi_week.sh

for i in {2..30}
do
    npm run generate -- --week $i
done