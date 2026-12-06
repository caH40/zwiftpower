// types
import { CpBestEffortsAdditional, UserResult } from '../types/types.interface.js';

export function setValueMax(results: UserResult[]) {
  if (!results.length) return [];

  let maxWatt = 0;
  let maxWattsPerKg = 0;
  let maxHeightInCentimeters = 0;
  let maxWeightInGrams = 0;
  let maxAvgHeartRate = 0;

  // поиск максимального значения
  for (const result of results) {
    if (result.sensorData.avgWatts.value > maxWatt) {
      maxWatt = result.sensorData.avgWatts.value;
    }
    if (result.wattsPerKg.value > maxWattsPerKg) {
      maxWattsPerKg = result.wattsPerKg.value;
    }
    if (result.profileData.heightInCentimeters.value > maxHeightInCentimeters) {
      maxHeightInCentimeters = result.profileData.heightInCentimeters.value;
    }
    if (result.profileData.weightInGrams.value > maxWeightInGrams) {
      maxWeightInGrams = result.profileData.weightInGrams.value;
    }
    if (result.sensorData.heartRateData.avgHeartRate.value > maxAvgHeartRate) {
      maxAvgHeartRate = result.sensorData.heartRateData.avgHeartRate.value;
    }
  }

  // присвоение максимального значения
  for (const result of results) {
    const valueAvgWatts = result.sensorData.avgWatts.value;
    if (valueAvgWatts === maxWatt) {
      result.sensorData.avgWatts.addition = maxWatt + 'max';
    } else {
      result.sensorData.avgWatts.addition = valueAvgWatts ? String(valueAvgWatts) : '';
    }

    const valueWattsPerKg = result.wattsPerKg.value;
    if (valueWattsPerKg === maxWattsPerKg) {
      result.wattsPerKg.addition = maxWattsPerKg + 'max';
    } else {
      result.wattsPerKg.addition = valueWattsPerKg ? String(valueWattsPerKg) : '';
    }

    const valueHeight = result.profileData.heightInCentimeters.value;
    if (valueHeight === maxHeightInCentimeters) {
      result.profileData.heightInCentimeters.addition = maxHeightInCentimeters + 'max';
    } else {
      result.profileData.heightInCentimeters.addition = valueHeight ? String(valueHeight) : '';
    }

    const valueWeight = result.profileData.weightInGrams.value;
    if (valueWeight === maxWeightInGrams) {
      result.profileData.weightInGrams.addition = maxWeightInGrams + 'max';
    } else {
      result.profileData.weightInGrams.addition = valueWeight ? String(valueWeight) : '';
    }

    const valueHeartRate = result.sensorData.heartRateData.avgHeartRate.value;
    if (valueHeartRate === maxAvgHeartRate) {
      result.sensorData.heartRateData.avgHeartRate.addition = maxAvgHeartRate + 'max';
    } else {
      result.sensorData.heartRateData.avgHeartRate.addition = valueHeartRate
        ? String(valueHeartRate)
        : '';
    }
  }

  setValueMaxCP(results); // максимальные значения для CP

  return results;
}

function setValueMaxCP(results: UserResult[]) {
  // Максимальные значения считаются и для FIT-данных, и для данных из протокола Zwift.
  setValueMaxCPByKey(results, 'cpBestEfforts');
  setValueMaxCPByKey(results, 'cpBestEffortsProtocol');
}

function setValueMaxCPByKey(
  results: UserResult[],
  key: 'cpBestEfforts' | 'cpBestEffortsProtocol'
) {
  const arrays = results
    .map((result) => result[key])
    .filter((array): array is CpBestEffortsAdditional[] => Boolean(array?.length));

  if (!arrays.length) {
    return;
  }

  const length = Math.max(...arrays.map((array) => array.length));

  for (let i = 0; i < length; i++) {
    let maxCPWatt = 0;
    let maxCPWattsPerKg = 0;
    // поиск максимального значения
    for (const array of arrays) {
      const cp = array[i];

      if (!cp) {
        continue;
      }

      if (cp.watts.value > maxCPWatt) {
        maxCPWatt = cp.watts.value;
      }
      if (cp.wattsKg.value > maxCPWattsPerKg) {
        maxCPWattsPerKg = cp.wattsKg.value;
      }
    }
    // присвоение максимального значения
    for (const array of arrays) {
      const cp = array[i];

      if (!cp) {
        continue;
      }

      const valueCPWatt = cp.watts.value;
      if (valueCPWatt === maxCPWatt) {
        cp.watts.addition = maxCPWatt + 'max';
      } else {
        cp.watts.addition = valueCPWatt ? String(valueCPWatt) : '';
      }

      const valueWattsKg = cp.wattsKg.value;
      if (valueWattsKg === maxCPWattsPerKg) {
        cp.wattsKg.addition = maxCPWattsPerKg + 'max';
      } else {
        cp.wattsKg.addition = valueWattsKg ? String(valueWattsKg) : '';
      }
    }
  }
}
