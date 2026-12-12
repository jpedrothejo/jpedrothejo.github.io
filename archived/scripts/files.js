const SERVER_URL = '';
let currentPath = '';

async function loadFiles(path = '') {
  currentPath = path;
  const listElement = document.getElementById('file-list');
  
  try {
    const response = await fetch(`${SERVER_URL}/list-files?path=${encodeURIComponent(path)}`, {
      headers: {
        'Bypass-Tunnel-Reminder': 'true'
      }
    });

    const data = await response.json();

    if (data.error) {
      listElement.innerHTML = `<tr><td colspan="3" style="color:red; padding:10px 8px;">error: ${String(data.error).toLowerCase()}</td></tr>`;
      return;
    }

    listElement.innerHTML = '';

    if (currentPath !== '') {
      const parentPath = currentPath.substring(0, currentPath.lastIndexOf('/')).replace(/\/$/, '');
      const backRow = document.createElement('tr');
      backRow.innerHTML = `<td colspan="3" style="padding:10px 8px">📁 <a href="#" onclick="loadFiles('${parentPath}'); return false;">.. (go back)</a></td>`;
      listElement.appendChild(backRow);
    }

    data.folders.forEach(folder => {
      const folderPath = currentPath ? `${currentPath}/${folder}` : folder;
      const row = document.createElement('tr');
      row.innerHTML = `
        <td style="padding:10px 8px">📁 <a href="#" onclick="loadFiles('${folderPath}'); return false;"><strong>${folder.toLowerCase()}/</strong></a></td>
        <td style="padding:10px 8px"></td>
        <td style="padding:10px 8px"></td>
      `;
      listElement.appendChild(row);
    });

    data.files.forEach(file => {
      const filename = typeof file === 'string' ? file : (file.name ?? file.filename ?? file.path ?? '');
      const filePath = currentPath ? `${currentPath}/${filename}` : filename;
      const size = typeof file === 'string' ? '' : (file.size ?? file.fileSize ?? file.sizeInBytes ?? '');
      const date = typeof file === 'string' ? '' : (file.date ?? file.modified ?? file.mtime ?? '');

      const row = document.createElement('tr');
      row.innerHTML = `
        <td style="padding:10px 8px">📄 <a href="${SERVER_URL}/download/${encodeURI(filePath)}" target="_blank">${filename.toLowerCase()}</a></td>
        <td style="padding:10px 8px">${String(size).toLowerCase()}</td>
        <td style="padding:10px 8px">${String(date).toLowerCase()}</td>
      `;
      listElement.appendChild(row);
    });

    if (data.folders.length === 0 && data.files.length === 0) {
      const emptyRow = document.createElement('tr');
      emptyRow.innerHTML = '<td colspan="3" style="padding:18px 8px;opacity:0.8">nothing to display..</td>';
      listElement.appendChild(emptyRow);
    }

  } catch (error) {
    console.error('Error fetching directory content:', error);
    listElement.innerHTML = '<tr><td colspan="3" style="color:red; padding:10px 8px;">failed to connect to the file server. as the description says, i can\'t use the file server because i don\'t have a domain.</td></tr>';
  }
}

loadFiles();